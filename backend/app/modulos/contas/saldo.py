"""Ponto de extensão entre o pagamento da conta e o saldo do mês (RF30).

A conta entra no saldo do mês uma vez só, pelo valor, sem lançamento no extrato. Paga
antes do vencimento, ela é descontada no mês do pagamento (#187); a regra fica em
`transacoes.servico.resumir_mes`, que lê a data do pagamento. Por isso marcar como paga
não grava nada aqui.

Se o time decidir lançar o pagamento no extrato, basta trocar ``ESTRATEGIA_SALDO`` por
uma implementação que grave o lançamento correspondente, sem alterar o router, o
serviço de contas ou a interface.
"""

from typing import Protocol

from app.modulos.contas.modelos import Conta


class EstrategiaSaldo(Protocol):  # mais ou menos interface em JAVA
    """Contrato para reagir à mudança de pagamento de uma conta."""

    def ao_alterar_pagamento(self, conta: Conta, paga: bool) -> None:
        """Aplica o efeito no saldo quando a conta muda de pendente/paga."""
        ...


class SaldoInalterado:
    """Pagar ou desfazer não grava lançamento.

    A conta já entra no saldo pelo próprio valor. Lançar também o pagamento
    descontaria o mesmo valor duas vezes.
    """

    def ao_alterar_pagamento(self, conta: Conta, paga: bool) -> None:
        pass


ESTRATEGIA_SALDO: EstrategiaSaldo = SaldoInalterado()
