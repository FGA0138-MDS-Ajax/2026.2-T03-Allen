import json
import uuid
from datetime import timedelta
from typing import Any

import valkey
from sqlalchemy import select
from sqlalchemy.orm import Session
from webauthn import (
    generate_authentication_options,
    generate_registration_options,
    options_to_json,
    verify_authentication_response,
    verify_registration_response,
)
from webauthn.helpers import base64url_to_bytes, bytes_to_base64url
from webauthn.helpers.exceptions import (
    InvalidAuthenticationResponse,
    InvalidAuthenticatorDataStructure,
    InvalidCBORData,
    InvalidJSONStructure,
    InvalidRegistrationResponse,
)
from webauthn.helpers.structs import (
    AuthenticatorAttachment,
    AuthenticatorSelectionCriteria,
    PublicKeyCredentialDescriptor,
    ResidentKeyRequirement,
    UserVerificationRequirement,
)

from app.modulos.identidade.modelos import Usuario
from app.modulos.identidade.seguranca import hash_telefone
from app.nucleo.config import settings

cliente = valkey.Valkey.from_url(settings.VALKEY_URL, decode_responses=True)

VALIDADE_DESAFIO = timedelta(minutes=5)
RESPOSTA_INVALIDA = (
    InvalidRegistrationResponse,
    InvalidAuthenticationResponse,
    InvalidAuthenticatorDataStructure,
    InvalidCBORData,
    InvalidJSONStructure,
    KeyError,
    TypeError,
    ValueError,
)


class BiometriaNaoAtivada(Exception):
    pass


class BiometriaRecusada(Exception):
    pass


class BiometriaIndisponivel(Exception):
    pass


def opcoes_registro(usuario: Usuario) -> dict[str, Any]:
    opcoes = generate_registration_options(
        rp_id=settings.WEBAUTHN_RP_ID,
        rp_name=settings.APP_NAME,
        user_id=usuario.id.bytes,
        user_name=usuario.nome,
        user_display_name=usuario.nome,
        exclude_credentials=_descritores(usuario),
        authenticator_selection=AuthenticatorSelectionCriteria(
            authenticator_attachment=AuthenticatorAttachment.PLATFORM,
            resident_key=ResidentKeyRequirement.PREFERRED,
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
    )
    _guardar_desafio("registro", usuario.id, opcoes.challenge)
    return json.loads(options_to_json(opcoes))


def registrar(sessao: Session, usuario: Usuario, credencial: dict[str, Any]) -> None:
    desafio = _consumir_desafio("registro", usuario.id)
    try:
        verificada = verify_registration_response(
            credential=credencial,
            expected_challenge=desafio,
            expected_rp_id=settings.WEBAUTHN_RP_ID,
            expected_origin=settings.WEBAUTHN_ORIGENS,
            require_user_verification=True,
        )
    except RESPOSTA_INVALIDA:
        raise BiometriaRecusada from None

    credenciais = _credenciais(usuario)
    credenciais[bytes_to_base64url(verificada.credential_id)] = {
        "public_key": bytes_to_base64url(verificada.credential_public_key),
        "sign_count": verificada.sign_count,
    }
    usuario.credencial_webauthn = json.dumps(credenciais)
    sessao.commit()


def opcoes_login(sessao: Session, telefone: str) -> dict[str, Any]:
    usuario = _usuario_com_biometria(sessao, telefone)
    opcoes = generate_authentication_options(
        rp_id=settings.WEBAUTHN_RP_ID,
        allow_credentials=_descritores(usuario),
        user_verification=UserVerificationRequirement.REQUIRED,
    )
    _guardar_desafio("login", usuario.id, opcoes.challenge)
    return json.loads(options_to_json(opcoes))


def autenticar(sessao: Session, telefone: str, credencial: dict[str, Any]) -> Usuario:
    usuario = _usuario_com_biometria(sessao, telefone)
    desafio = _consumir_desafio("login", usuario.id)
    credenciais = _credenciais(usuario)
    salva = credenciais.get(credencial.get("id"))
    if salva is None:
        raise BiometriaRecusada
    try:
        verificada = verify_authentication_response(
            credential=credencial,
            expected_challenge=desafio,
            expected_rp_id=settings.WEBAUTHN_RP_ID,
            expected_origin=settings.WEBAUTHN_ORIGENS,
            credential_public_key=base64url_to_bytes(salva["public_key"]),
            credential_current_sign_count=salva.get("sign_count", 0),
            require_user_verification=True,
        )
    except RESPOSTA_INVALIDA:
        raise BiometriaRecusada from None

    salva["sign_count"] = verificada.new_sign_count
    usuario.credencial_webauthn = json.dumps(credenciais)
    sessao.commit()
    return usuario


def _usuario_com_biometria(sessao: Session, telefone: str) -> Usuario:
    usuario = sessao.scalar(
        select(Usuario).where(Usuario.hash_telefone == hash_telefone(telefone))
    )
    if usuario is None or not _credenciais(usuario):
        raise BiometriaNaoAtivada
    return usuario


def _credenciais(usuario: Usuario) -> dict[str, dict[str, Any]]:
    try:
        salvas = json.loads(usuario.credencial_webauthn or "{}")
    except json.JSONDecodeError:
        return {}
    if not isinstance(salvas, dict):
        return {}
    return {
        id_credencial: dados
        for id_credencial, dados in salvas.items()
        if isinstance(dados, dict) and "public_key" in dados
    }


def _descritores(usuario: Usuario) -> list[PublicKeyCredentialDescriptor]:
    return [
        PublicKeyCredentialDescriptor(id=base64url_to_bytes(id_credencial))
        for id_credencial in _credenciais(usuario)
    ]


def _chave(tipo: str, id_usuario: uuid.UUID) -> str:
    return f"vero:webauthn:{tipo}:{id_usuario}"


def _guardar_desafio(tipo: str, id_usuario: uuid.UUID, desafio: bytes) -> None:
    try:
        cliente.set(
            _chave(tipo, id_usuario),
            bytes_to_base64url(desafio),
            ex=int(VALIDADE_DESAFIO.total_seconds()),
        )
    except valkey.ValkeyError:
        raise BiometriaIndisponivel from None


def _consumir_desafio(tipo: str, id_usuario: uuid.UUID) -> bytes:
    try:
        salvo = cliente.getdel(_chave(tipo, id_usuario))
    except valkey.ValkeyError:
        raise BiometriaIndisponivel from None
    if salvo is None:
        raise BiometriaRecusada
    return base64url_to_bytes(salvo)
