"""Rota de exportação do resumo das finanças (RF38).

Com o acompanhante (RF06), o resumo é sempre o do titular que ele acompanha.
"""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.modulos.identidade.seguranca import Acesso, acesso_aos_dados
from app.modulos.resumo import exportacao
from app.modulos.resumo.exportacao import Formato
from app.modulos.resumo.mensagens import Message
from app.nucleo.banco import obter_sessao

router = APIRouter(prefix="/api/v1/resumo", tags=["resumo"])

_TIPO_DO_ARQUIVO = {
    Formato.PDF: "application/pdf",
    Formato.CSV: "text/csv; charset=utf-8",
}


@router.get(
    "/exportar",
    response_class=Response,
    responses={
        200: {
            "content": {"application/pdf": {}, "text/csv": {}},
            "description": "Arquivo do resumo do mês, para baixar.",
        }
    },
)
def exportar(
    mes: str | None = None,
    formato: str = Formato.PDF,
    acesso: Acesso = Depends(acesso_aos_dados),
    sessao: Session = Depends(obter_sessao),
) -> Response:
    """Resumo de um mês (`mes=AAAA-MM`; sem ele, o mês atual) em PDF ou CSV. O
    acompanhante autorizado recebe o resumo do titular (#202)."""
    try:
        escolhido = Formato(formato.lower())
    except ValueError:
        raise _dado_errado(Message.FORMATO_INVALIDO) from None
    try:
        resumo = exportacao.montar(
            sessao, acesso.titular.id, mes or exportacao.mes_atual()
        )
    except exportacao.MesInvalido:
        raise _dado_errado(Message.MES_INVALIDO) from None

    conteudo = (
        exportacao.gerar_pdf(resumo)
        if escolhido == Formato.PDF
        else exportacao.gerar_csv(resumo)
    )
    nome = exportacao.nome_do_arquivo(resumo, escolhido)
    return Response(
        content=conteudo,
        media_type=_TIPO_DO_ARQUIVO[escolhido],
        headers={"Content-Disposition": f'attachment; filename="{nome}"'},
    )


def _dado_errado(mensagem: Message) -> HTTPException:
    return HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, mensagem.message)
