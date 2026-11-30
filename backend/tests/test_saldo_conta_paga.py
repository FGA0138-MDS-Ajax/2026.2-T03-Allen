"""#187: a conta paga antes do vencimento é descontada do saldo no mês do pagamento."""

from datetime import UTC, date, datetime, timedelta
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.modulos.contas.esquemas import hoje_brasilia
from app.modulos.contas.modelos import Conta
from app.modulos.identidade.modelos import Usuario
from app.modulos.transacoes import servico

SALDO = "/api/v1/transacoes/saldo"


def _mes(dia: date) -> str:
    return dia.strftime("%Y-%m")


def _primeiro_dia_do_mes_seguinte(dia: date) -> date:
    return (dia.replace(day=28) + timedelta(days=4)).replace(day=1)


def _conta(
    sessao: Session,
    usuario: Usuario,
    vencimento: date,
    pagamento: datetime | None = None,
    valor: str = "187.35",
) -> Conta:
    conta = Conta(
        usuario_id=usuario.id,
        valor=Decimal(valor),
        vencimento_em=vencimento,
        descricao="Luz",
        pagamento_em=pagamento,
    )
    sessao.add(conta)
    sessao.commit()
    return conta


def _contas_do_mes(sessao: Session, usuario: Usuario, mes: str) -> Decimal:
    return servico.resumir_mes(sessao, usuario.id, mes).contas


def test_pagar_conta_do_mes_seguinte_desconta_no_saldo_de_hoje(
    cliente_logado: TestClient,
) -> None:
    hoje = hoje_brasilia()
    vencimento = _primeiro_dia_do_mes_seguinte(hoje) + timedelta(days=9)
    conta = cliente_logado.post(
        "/api/v1/contas",
        json={"vencimento_em": vencimento.isoformat(), "valor": "187.35"},
    ).json()
    antes = cliente_logado.get(SALDO, params={"mes": _mes(hoje)}).json()

    resposta = cliente_logado.patch(
        f"/api/v1/contas/{conta['id']}/pagamento", json={"paga": True}
    )

    assert resposta.status_code == 200
    depois = cliente_logado.get(SALDO, params={"mes": _mes(hoje)}).json()
    assert Decimal(depois["contas"]) == Decimal(antes["contas"]) + Decimal("187.35")
    assert Decimal(depois["saldo"]) == Decimal(antes["saldo"]) - Decimal("187.35")
    mes_do_vencimento = cliente_logado.get(
        SALDO, params={"mes": _mes(vencimento)}
    ).json()
    assert Decimal(mes_do_vencimento["contas"]) == Decimal("0.00")


def test_desfazer_o_pagamento_devolve_a_conta_ao_mes_do_vencimento(
    cliente_logado: TestClient,
) -> None:
    hoje = hoje_brasilia()
    vencimento = _primeiro_dia_do_mes_seguinte(hoje) + timedelta(days=9)
    conta = cliente_logado.post(
        "/api/v1/contas",
        json={"vencimento_em": vencimento.isoformat(), "valor": "187.35"},
    ).json()
    url = f"/api/v1/contas/{conta['id']}/pagamento"
    cliente_logado.patch(url, json={"paga": True})

    cliente_logado.patch(url, json={"paga": False})

    mes_atual = cliente_logado.get(SALDO, params={"mes": _mes(hoje)}).json()
    mes_do_vencimento = cliente_logado.get(
        SALDO, params={"mes": _mes(vencimento)}
    ).json()
    assert Decimal(mes_atual["contas"]) == Decimal("0.00")
    assert Decimal(mes_do_vencimento["contas"]) == Decimal("187.35")


def test_conta_pendente_fica_no_mes_do_vencimento(
    sessao: Session, usuario: Usuario
) -> None:
    _conta(sessao, usuario, date(2026, 12, 10))

    assert _contas_do_mes(sessao, usuario, "2026-11") == Decimal("0.00")
    assert _contas_do_mes(sessao, usuario, "2026-12") == Decimal("187.35")


def test_conta_paga_adiantada_sai_do_mes_do_vencimento(
    sessao: Session, usuario: Usuario
) -> None:
    _conta(
        sessao,
        usuario,
        date(2026, 12, 10),
        pagamento=datetime(2026, 11, 20, 15, 0, tzinfo=UTC),
    )

    assert _contas_do_mes(sessao, usuario, "2026-11") == Decimal("187.35")
    assert _contas_do_mes(sessao, usuario, "2026-12") == Decimal("0.00")


def test_conta_paga_com_atraso_continua_no_mes_do_vencimento(
    sessao: Session, usuario: Usuario
) -> None:
    _conta(
        sessao,
        usuario,
        date(2026, 10, 28),
        pagamento=datetime(2026, 11, 3, 15, 0, tzinfo=UTC),
    )

    assert _contas_do_mes(sessao, usuario, "2026-10") == Decimal("187.35")
    assert _contas_do_mes(sessao, usuario, "2026-11") == Decimal("0.00")


def test_conta_paga_no_mesmo_mes_nao_muda_de_mes(
    sessao: Session, usuario: Usuario
) -> None:
    _conta(
        sessao,
        usuario,
        date(2026, 11, 25),
        pagamento=datetime(2026, 11, 5, 15, 0, tzinfo=UTC),
    )

    assert _contas_do_mes(sessao, usuario, "2026-11") == Decimal("187.35")


def test_pagamento_na_ultima_noite_do_mes_conta_pelo_horario_de_brasilia(
    sessao: Session, usuario: Usuario
) -> None:
    _conta(
        sessao,
        usuario,
        date(2026, 12, 10),
        pagamento=datetime(2026, 12, 1, 2, 30, tzinfo=UTC),
    )

    assert _contas_do_mes(sessao, usuario, "2026-11") == Decimal("187.35")
    assert _contas_do_mes(sessao, usuario, "2026-12") == Decimal("0.00")


def test_saldo_desconta_a_conta_paga_uma_vez_so(
    sessao: Session, usuario: Usuario
) -> None:
    _conta(
        sessao,
        usuario,
        date(2026, 12, 10),
        pagamento=datetime(2026, 11, 20, 15, 0, tzinfo=UTC),
    )
    _conta(sessao, usuario, date(2026, 11, 28), valor="80.00")

    novembro = servico.resumir_mes(sessao, usuario.id, "2026-11")
    dezembro = servico.resumir_mes(sessao, usuario.id, "2026-12")

    assert novembro.contas == Decimal("267.35")
    assert novembro.saldo == Decimal("-267.35")
    assert dezembro.contas == Decimal("0.00")
