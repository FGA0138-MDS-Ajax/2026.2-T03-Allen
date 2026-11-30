import { describe, it, expect } from 'vitest';
import { Lancamento, saldoPorDia } from './dadosDoMes';

const criarLancamento = (parcial: Partial<Lancamento>): Lancamento => ({
  id: '1',
  data: '2026-11-01',
  dia: 1,
  tipo: 'entrada',
  centavos: 100000,
  categoria: 'Salário',
  categoriaId: null,
  origem: 'manual',
  ...parcial,
});

describe('saldoPorDia (#189)', () => {
  it('desconta contas a pagar do mês na data de vencimento e reserva as que vencem depois de hoje', () => {
    const itens: Lancamento[] = [
      criarLancamento({ id: 'e1', dia: 1, tipo: 'entrada', centavos: 300000 }),
      criarLancamento({
        id: 'g1',
        dia: 4,
        data: '2026-11-04',
        tipo: 'gasto',
        centavos: 10000,
      }),
    ];

    const pontos = saldoPorDia(itens, 10, {
      contasDoMes: [
        { dia: 5, centavos: 50000 }, // vence antes/até hoje (dia 10)
        { dia: 20, centavos: 70000 }, // vence depois de hoje, mas já entra reservada no mês
      ],
      totalContasMesCentavos: 120000,
    });

    // Dia 1: 3000 - 700 (conta do dia 20 reservada) = 2300
    expect(pontos[0]).toEqual({ dia: 1, saldo: 230000 });
    // Dia 4: 2300 - 100 (gasto) = 2200
    expect(pontos[3]).toEqual({ dia: 4, saldo: 220000 });
    // Dia 5: 2200 - 500 (conta do dia 5) = 1700
    expect(pontos[4]).toEqual({ dia: 5, saldo: 170000 });
    // Último ponto (dia 10) bate exatamente com entradas - gastos - contas = 3000 - 100 - 1200 = 1700
    expect(pontos[pontos.length - 1]).toEqual({ dia: 10, saldo: 170000 });
  });

  it('não desconta duas vezes gasto automático (origem recorrente) já contabilizado nas contas do mês', () => {
    const itens: Lancamento[] = [
      criarLancamento({ id: 'e1', dia: 1, tipo: 'entrada', centavos: 200000 }),
      criarLancamento({
        id: 'r1',
        dia: 5,
        data: '2026-11-05',
        tipo: 'gasto',
        centavos: 60000,
        origem: 'recorrente',
      }),
    ];

    const pontos = saldoPorDia(itens, 10, {
      contasDoMes: [{ dia: 5, centavos: 60000 }],
      totalContasMesCentavos: 60000,
    });

    // Dia 10: 2000 - 600 = 1400 (não 800!)
    expect(pontos[pontos.length - 1]).toEqual({ dia: 10, saldo: 140000 });
  });
});
