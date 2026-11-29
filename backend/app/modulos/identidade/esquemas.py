import re
import uuid
from datetime import datetime
from typing import Annotated, Any

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, StringConstraints

from app.modulos.identidade.mensagens import Message


def normalizar_telefone(valor: str) -> str:
    """Guarda o celular só com dígitos, com o código do país (ex.: 5561999998888)."""
    digitos = re.sub(r"\D", "", valor)
    if len(digitos) in (10, 11):
        digitos = "55" + digitos
    if len(digitos) == 12 and digitos.startswith("55"):
        digitos = digitos[:4] + "9" + digitos[4:]
    if not (len(digitos) in (12, 13) and digitos.startswith("55")):
        raise ValueError(Message.TELEFONE_INVALIDO.message)
    return digitos


def validar_pin(valor: str) -> str:
    if not re.fullmatch(r"\d{4,6}", valor):
        raise ValueError(Message.PIN_INVALIDO.message)
    return valor


def validar_codigo(valor: str) -> str:
    if not re.fullmatch(r"\d{6}", valor):
        raise ValueError(Message.CODIGO_FORMATO.message)
    return valor


Telefone = Annotated[str, AfterValidator(normalizar_telefone)]
Pin = Annotated[str, AfterValidator(validar_pin)]
Codigo = Annotated[str, AfterValidator(validar_codigo)]
Nome = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)
]


class CadastroEntrada(BaseModel):
    nome: Nome
    telefone: Telefone
    email: EmailStr
    pin: Pin


class LoginPinEntrada(BaseModel):
    telefone: Telefone
    pin: str


class UsuarioSaida(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    nome: str
    telefone: str
    email: str
    tem_pin: bool


class EsqueciPinEntrada(BaseModel):
    telefone: Telefone


class EsqueciPinSaida(BaseModel):
    # Igual com ou sem conta, para não revelar quem usa o Vero (RNF05)
    mensagem: str
    validade_minutos: int


class RedefinirPinEntrada(BaseModel):
    telefone: Telefone
    codigo: Codigo
    novo_pin: Pin


class TrocarPinEntrada(BaseModel):
    pin_atual: str
    novo_pin: Pin


class TokenSaida(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expira_em: int


class ConviteEntrada(BaseModel):
    telefone: Telefone


class ConviteRecebidoSaida(BaseModel):
    id_titular: uuid.UUID
    nome_titular: str
    status: str
    data_convite: datetime


class RegistroBiometriaEntrada(BaseModel):
    credencial: dict[str, Any]


class OpcoesLoginBiometriaEntrada(BaseModel):
    usuario_telefone: Telefone


class LoginBiometriaEntrada(BaseModel):
    usuario_telefone: Telefone
    credencial: dict[str, Any]


class BiometriaSaida(BaseModel):
    mensagem: str
