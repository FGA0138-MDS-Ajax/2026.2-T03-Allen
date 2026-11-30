"""Rotas de investimentos (RF35)."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.modulos.identidade.modelos import Usuario
from app.modulos.identidade.seguranca import usuario_atual
from app.modulos.investimentos import servico
from app.modulos.investimentos.esquemas import (
    InvestimentoCadastroEntrada,
    InvestimentoEdicaoEntrada,
    InvestimentoSaida,
)
from app.modulos.investimentos.mensagens import Message
from app.modulos.investimentos.modelos import Investimento
from app.nucleo.banco import obter_sessao

router = APIRouter(prefix="/api/v1/investimentos", tags=["investimentos"])


@router.post("", response_model=InvestimentoSaida, status_code=status.HTTP_201_CREATED)
def cadastrar(
    dados: InvestimentoCadastroEntrada,
    usuario: Usuario = Depends(usuario_atual),
    sessao: Session = Depends(obter_sessao),
) -> Investimento:
    return servico.cadastrar(sessao, usuario.id, dados)


@router.get("", response_model=list[InvestimentoSaida])
def listar(
    usuario: Usuario = Depends(usuario_atual),
    sessao: Session = Depends(obter_sessao),
) -> list[Investimento]:
    return servico.listar(sessao, usuario.id)


@router.patch("/{investimento_id}", response_model=InvestimentoSaida)
def editar(
    investimento_id: uuid.UUID,
    dados: InvestimentoEdicaoEntrada,
    usuario: Usuario = Depends(usuario_atual),
    sessao: Session = Depends(obter_sessao),
) -> Investimento:
    """RF35 (#207): corrige um investimento, com as mesmas regras do cadastro."""
    try:
        investimento = servico.editar(sessao, usuario.id, investimento_id, dados)
    except ValidationError as erro:
        # Mesmo formato de erro do cadastro: campo e mensagem simples
        raise RequestValidationError(erro.errors()) from None
    if investimento is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, Message.INVESTIMENTO_NAO_ENCONTRADO.message
        )
    return investimento
