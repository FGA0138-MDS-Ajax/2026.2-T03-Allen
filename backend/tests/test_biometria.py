import base64
import hashlib
import json
import secrets
import struct
import uuid
from datetime import timedelta
from typing import Any

import cbor2
import fakeredis
import jwt
import pytest
import valkey
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.modulos.identidade import biometria
from app.modulos.identidade.modelos import Acompanhante, Usuario
from app.modulos.identidade.seguranca import criar_token, gerar_hash, hash_telefone
from app.nucleo.config import settings

BASE = "/api/v1/auth/webauthn"
ORIGEM = "http://localhost:5173"


def _b64url(dados: bytes) -> str:
    return base64.urlsafe_b64encode(dados).rstrip(b"=").decode()


class Autenticador:
    def __init__(self, rp_id: str = "localhost") -> None:
        self.chave = ec.generate_private_key(ec.SECP256R1())
        self.id = secrets.token_bytes(16)
        self.contador = 0
        self.rp_id = rp_id

    def _chave_cose(self) -> bytes:
        numeros = self.chave.public_key().public_numbers()
        return cbor2.dumps(
            {
                1: 2,
                3: -7,
                -1: 1,
                -2: numeros.x.to_bytes(32, "big"),
                -3: numeros.y.to_bytes(32, "big"),
            }
        )

    def _dados_cliente(self, tipo: str, desafio: str, origem: str) -> bytes:
        return json.dumps(
            {"type": tipo, "challenge": desafio, "origin": origem, "crossOrigin": False}
        ).encode()

    def registrar(self, opcoes: dict[str, Any], origem: str = ORIGEM) -> dict[str, Any]:
        dados_autenticador = (
            hashlib.sha256(self.rp_id.encode()).digest()
            + bytes([0x45])
            + struct.pack(">I", self.contador)
            + bytes(16)
            + struct.pack(">H", len(self.id))
            + self.id
            + self._chave_cose()
        )
        atestado = cbor2.dumps(
            {"fmt": "none", "attStmt": {}, "authData": dados_autenticador}
        )
        dados_cliente = self._dados_cliente(
            "webauthn.create", opcoes["challenge"], origem
        )
        return {
            "id": _b64url(self.id),
            "rawId": _b64url(self.id),
            "type": "public-key",
            "response": {
                "clientDataJSON": _b64url(dados_cliente),
                "attestationObject": _b64url(atestado),
                "transports": ["internal"],
            },
            "clientExtensionResults": {},
            "authenticatorAttachment": "platform",
        }

    def assinar(
        self, opcoes: dict[str, Any], origem: str = ORIGEM, flags: int = 0x05
    ) -> dict[str, Any]:
        self.contador += 1
        dados_autenticador = (
            hashlib.sha256(self.rp_id.encode()).digest()
            + bytes([flags])
            + struct.pack(">I", self.contador)
        )
        dados_cliente = self._dados_cliente("webauthn.get", opcoes["challenge"], origem)
        assinatura = self.chave.sign(
            dados_autenticador + hashlib.sha256(dados_cliente).digest(),
            ec.ECDSA(hashes.SHA256()),
        )
        return {
            "id": _b64url(self.id),
            "rawId": _b64url(self.id),
            "type": "public-key",
            "response": {
                "clientDataJSON": _b64url(dados_cliente),
                "authenticatorData": _b64url(dados_autenticador),
                "signature": _b64url(assinatura),
            },
            "clientExtensionResults": {},
            "authenticatorAttachment": "platform",
        }


@pytest.fixture(autouse=True)
def valkey_falso(monkeypatch: pytest.MonkeyPatch) -> fakeredis.FakeRedis:
    falso = fakeredis.FakeRedis(decode_responses=True)
    monkeypatch.setattr(biometria, "cliente", falso)
    return falso


def _pessoa(sessao: Session, nome: str) -> Usuario:
    telefone = f"55619{secrets.randbelow(100_000_000):08d}"
    usuario = Usuario(
        id=uuid.uuid4(),
        nome=nome,
        hash_telefone=hash_telefone(telefone),
        telefone=telefone,
        email=f"{uuid.uuid4().hex[:8]}@vero.com",
        hash_pin=gerar_hash("123456"),
        tentativas=0,
    )
    sessao.add(usuario)
    sessao.flush()
    return usuario


def _cabecalho(usuario: Usuario, **extra: Any) -> dict[str, str]:
    token = criar_token(
        usuario.id, "pin", timedelta(hours=1), usuario.versao_token, **extra
    )
    return {"Authorization": f"Bearer {token}"}


def _ativar(cliente: TestClient, usuario: Usuario, autenticador: Autenticador) -> None:
    opcoes = cliente.post(f"{BASE}/registro/opcoes", headers=_cabecalho(usuario))
    assert opcoes.status_code == 200
    resposta = cliente.post(
        f"{BASE}/registro",
        json={"credencial": autenticador.registrar(opcoes.json())},
        headers=_cabecalho(usuario),
    )
    assert resposta.status_code == 200


def _opcoes_login(cliente: TestClient, usuario: Usuario) -> dict[str, Any]:
    resposta = cliente.post(
        f"{BASE}/login/opcoes", json={"usuario_telefone": usuario.telefone}
    )
    assert resposta.status_code == 200
    return resposta.json()


def _entrar(cliente: TestClient, usuario: Usuario, credencial: dict[str, Any]) -> Any:
    return cliente.post(
        f"{BASE}/login",
        json={"usuario_telefone": usuario.telefone, "credencial": credencial},
    )


def test_ativa_a_digital_e_entra_com_ela(cliente: TestClient, sessao: Session):
    maria = _pessoa(sessao, "Maria")
    autenticador = Autenticador()
    _ativar(cliente, maria, autenticador)

    opcoes = _opcoes_login(cliente, maria)
    assert opcoes["rpId"] == settings.WEBAUTHN_RP_ID
    assert opcoes["userVerification"] == "required"
    assert [c["id"] for c in opcoes["allowCredentials"]] == [_b64url(autenticador.id)]

    resposta = _entrar(cliente, maria, autenticador.assinar(opcoes))

    assert resposta.status_code == 200
    token = resposta.json()["access_token"]
    dados = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITMO])
    assert dados["sub"] == str(maria.id)
    assert dados["metodo"] == "biometria"
    historico = cliente.get(
        "/api/v1/transacoes", headers={"Authorization": f"Bearer {token}"}
    )
    assert historico.status_code == 200


def test_registro_guarda_so_a_chave_publica_e_o_contador(
    cliente: TestClient, sessao: Session
):
    maria = _pessoa(sessao, "Maria")
    autenticador = Autenticador()
    _ativar(cliente, maria, autenticador)

    sessao.refresh(maria)
    salvas = json.loads(maria.credencial_webauthn)
    assert list(salvas) == [_b64url(autenticador.id)]
    assert set(salvas[_b64url(autenticador.id)]) == {"public_key", "sign_count"}


@pytest.mark.parametrize("rota", ["/registro/opcoes", "/registro"])
def test_registro_exige_login(cliente: TestClient, rota: str):
    resposta = cliente.post(f"{BASE}{rota}", json={"credencial": {}})

    assert resposta.status_code == 401


def test_token_de_acompanhante_nao_registra_digital_no_titular(
    cliente: TestClient, sessao: Session
):
    maria = _pessoa(sessao, "Maria")
    ana = _pessoa(sessao, "Ana")
    sessao.add(
        Acompanhante(
            id_usuario_titular=maria.id,
            id_usuario_acompanhante=ana.id,
            ic_pode_editar=True,
            status="autorizado",
        )
    )
    sessao.flush()

    resposta = cliente.post(
        f"{BASE}/registro/opcoes", headers=_cabecalho(ana, id_titular=maria.id)
    )

    assert resposta.status_code == 403


def test_credencial_fica_na_conta_de_quem_esta_logado(
    cliente: TestClient, sessao: Session
):
    maria = _pessoa(sessao, "Maria")
    joao = _pessoa(sessao, "João")
    _ativar(cliente, maria, Autenticador())

    sessao.refresh(joao)
    assert joao.credencial_webauthn is None
    resposta = cliente.post(
        f"{BASE}/login/opcoes", json={"usuario_telefone": joao.telefone}
    )
    assert resposta.status_code == 400


def test_pedir_desafio_nao_derruba_as_sessoes(cliente: TestClient, sessao: Session):
    maria = _pessoa(sessao, "Maria")
    _ativar(cliente, maria, Autenticador())
    sessao.refresh(maria)
    versao = maria.versao_token
    cabecalho = _cabecalho(maria)

    for _ in range(3):
        _opcoes_login(cliente, maria)
        cliente.post(f"{BASE}/registro/opcoes", headers=cabecalho)

    sessao.refresh(maria)
    assert maria.versao_token == versao
    assert cliente.get("/api/v1/transacoes", headers=cabecalho).status_code == 200


def test_assinatura_de_outra_chave_e_recusada(cliente: TestClient, sessao: Session):
    maria = _pessoa(sessao, "Maria")
    verdadeiro = Autenticador()
    _ativar(cliente, maria, verdadeiro)
    falso = Autenticador()
    falso.id = verdadeiro.id

    resposta = _entrar(cliente, maria, falso.assinar(_opcoes_login(cliente, maria)))

    assert resposta.status_code == 401
    assert "access_token" not in resposta.json()


def test_desafio_so_vale_uma_vez(cliente: TestClient, sessao: Session):
    maria = _pessoa(sessao, "Maria")
    autenticador = Autenticador()
    _ativar(cliente, maria, autenticador)
    credencial = autenticador.assinar(_opcoes_login(cliente, maria))

    assert _entrar(cliente, maria, credencial).status_code == 200
    assert _entrar(cliente, maria, credencial).status_code == 401


def test_resposta_de_um_desafio_antigo_e_recusada(cliente: TestClient, sessao: Session):
    maria = _pessoa(sessao, "Maria")
    autenticador = Autenticador()
    _ativar(cliente, maria, autenticador)
    antiga = autenticador.assinar(_opcoes_login(cliente, maria))
    _opcoes_login(cliente, maria)

    assert _entrar(cliente, maria, antiga).status_code == 401


def test_desafio_vence_em_cinco_minutos(
    cliente: TestClient, sessao: Session, valkey_falso: fakeredis.FakeRedis
):
    maria = _pessoa(sessao, "Maria")
    autenticador = Autenticador()
    _ativar(cliente, maria, autenticador)
    opcoes = _opcoes_login(cliente, maria)
    chave = f"vero:webauthn:login:{maria.id}"

    assert 0 < valkey_falso.ttl(chave) <= 5 * 60
    valkey_falso.delete(chave)
    assert _entrar(cliente, maria, autenticador.assinar(opcoes)).status_code == 401


def test_origem_diferente_e_recusada(cliente: TestClient, sessao: Session):
    maria = _pessoa(sessao, "Maria")
    autenticador = Autenticador()
    _ativar(cliente, maria, autenticador)
    opcoes = _opcoes_login(cliente, maria)

    resposta = _entrar(
        cliente, maria, autenticador.assinar(opcoes, origem="https://site-falso.com")
    )

    assert resposta.status_code == 401


def test_registro_de_origem_diferente_e_recusado_sem_derrubar_a_sessao(
    cliente: TestClient, sessao: Session
):
    maria = _pessoa(sessao, "Maria")
    cabecalho = _cabecalho(maria)
    opcoes = cliente.post(f"{BASE}/registro/opcoes", headers=cabecalho).json()

    resposta = cliente.post(
        f"{BASE}/registro",
        json={
            "credencial": Autenticador().registrar(
                opcoes, origem="https://site-falso.com"
            )
        },
        headers=cabecalho,
    )

    assert resposta.status_code == 400
    sessao.refresh(maria)
    assert maria.credencial_webauthn is None


def test_sem_verificacao_do_usuario_no_aparelho_e_recusada(
    cliente: TestClient, sessao: Session
):
    maria = _pessoa(sessao, "Maria")
    autenticador = Autenticador()
    _ativar(cliente, maria, autenticador)

    resposta = _entrar(
        cliente, maria, autenticador.assinar(_opcoes_login(cliente, maria), flags=0x01)
    )

    assert resposta.status_code == 401


def test_contador_que_volta_indica_chave_clonada(cliente: TestClient, sessao: Session):
    maria = _pessoa(sessao, "Maria")
    autenticador = Autenticador()
    _ativar(cliente, maria, autenticador)
    assert (
        _entrar(
            cliente, maria, autenticador.assinar(_opcoes_login(cliente, maria))
        ).status_code
        == 200
    )

    autenticador.contador = 0
    resposta = _entrar(
        cliente, maria, autenticador.assinar(_opcoes_login(cliente, maria))
    )

    assert resposta.status_code == 401


def test_credencial_de_outra_pessoa_nao_entra(cliente: TestClient, sessao: Session):
    maria = _pessoa(sessao, "Maria")
    joao = _pessoa(sessao, "João")
    da_maria = Autenticador()
    _ativar(cliente, maria, da_maria)
    _ativar(cliente, joao, Autenticador())

    resposta = _entrar(cliente, joao, da_maria.assinar(_opcoes_login(cliente, joao)))

    assert resposta.status_code == 401


def test_celular_sem_digital_e_celular_sem_conta_recebem_a_mesma_resposta(
    cliente: TestClient, sessao: Session
):
    maria = _pessoa(sessao, "Maria")

    sem_digital = cliente.post(
        f"{BASE}/login/opcoes", json={"usuario_telefone": maria.telefone}
    )
    sem_conta = cliente.post(
        f"{BASE}/login/opcoes", json={"usuario_telefone": "61900000000"}
    )

    assert sem_digital.status_code == sem_conta.status_code == 400
    assert sem_digital.json() == sem_conta.json()


@pytest.mark.parametrize(
    "credencial", [{}, {"id": "abc"}, {"id": "abc", "response": 1}]
)
def test_credencial_malformada_e_recusada_sem_erro_500(
    cliente: TestClient, sessao: Session, credencial: dict[str, Any]
):
    maria = _pessoa(sessao, "Maria")
    _ativar(cliente, maria, Autenticador())
    _opcoes_login(cliente, maria)

    assert _entrar(cliente, maria, credencial).status_code == 401

    cabecalho = _cabecalho(maria)
    cliente.post(f"{BASE}/registro/opcoes", headers=cabecalho)
    registro = cliente.post(
        f"{BASE}/registro", json={"credencial": credencial}, headers=cabecalho
    )
    assert registro.status_code == 400


def test_valkey_fora_do_ar_retorna_503(
    cliente: TestClient, sessao: Session, monkeypatch: pytest.MonkeyPatch
):
    class ValkeyFora:
        def set(self, *args: Any, **kwargs: Any) -> None:
            raise valkey.ConnectionError("fora do ar")

        def getdel(self, *args: Any) -> None:
            raise valkey.ConnectionError("fora do ar")

    maria = _pessoa(sessao, "Maria")
    monkeypatch.setattr(biometria, "cliente", ValkeyFora())

    resposta = cliente.post(f"{BASE}/registro/opcoes", headers=_cabecalho(maria))

    assert resposta.status_code == 503
