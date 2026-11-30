import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Extrato } from './Extrato';
import * as servicos from '../../servicos';
import * as transacoes from '../../servicos/transacoes';
import { mesAtual, prepararApiFalsa, transacao } from '../../test/apiFalsa';

const mockNavegar = vi.fn();

vi.mock('../../router', () => ({
  useNavegacao: () => ({
    navegar: mockNavegar,
    rota: '/extrato',
  }),
}));

vi.mock('../../servicos', () => ({
  listarContas: vi.fn(),
  excluirConta: vi.fn(),
  estaAutenticado: vi.fn().mockReturnValue(true),
  limparSessao: vi.fn(),
  ErroApi: class ErroApi extends Error {
    status: number;
    detalhe: string;
    constructor(status: number, detalhe: string) {
      super(detalhe);
      this.status = status;
      this.detalhe = detalhe;
    }
  },
}));

vi.mock('../../servicos/transacoes', async (original) => ({
  ...(await original<typeof import('../../servicos/transacoes')>()),
  listarTransacoes: vi.fn(),
  anotarTransacao: vi.fn(),
  editarTransacao: vi.fn(),
  excluirTransacao: vi.fn(),
  obterSaldoMes: vi.fn(),
}));

vi.mock('../../servicos/categorias', () => ({
  listarCategorias: vi.fn(),
}));

const mockContas: servicos.ContaSaida[] = [
  {
    id: '1',
    descricao: 'Conta de Luz',
    valor: 185.5,
    vencimento_em: `${mesAtual()}-20`,
    categoria_id: null,
    status: 'paga',
    pagamento_em: `${mesAtual()}-10T10:00:00`,
    criado_em: `${mesAtual()}-01T10:00:00`,
  },
];

const GASTO = transacao({
  id: 'gasto-1',
  tipo: 'saida',
  valor: '50.00',
  data: `${mesAtual()}-02`,
  categoria_id: 2,
});
const ENTRADA = transacao({
  id: 'entrada-1',
  tipo: 'entrada',
  valor: '3300.00',
  data: `${mesAtual()}-01`,
  descricao: 'Salário / Renda',
});

describe('Página Extrato de Movimentações', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(servicos.listarContas).mockResolvedValue(mockContas);
    prepararApiFalsa([GASTO, ENTRADA], {
      entradas: '3300.00',
      gastos: '50.00',
      contas: '185.50',
      saldo: '3064.50',
    });
  });

  it('renderiza o cabeçalho, resumo consolidado e movimentações unificadas', async () => {
    render(<Extrato />);

    expect(
      screen.getByRole('heading', { name: /extrato de movimentações/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /entradas/i })).toBeInTheDocument();
    expect(screen.getByText('Saldo que Sobra')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Conta de Luz')).toBeInTheDocument();
      expect(screen.getByText('Mercado')).toBeInTheDocument();
      expect(screen.getByText('Salário / Renda')).toBeInTheDocument();
    });
  });

  it('usa o saldo da API: conta paga continua descontada (#77)', async () => {
    render(<Extrato />);

    expect(await screen.findByText(/=\s*R\$\s*3\.064,50/)).toBeInTheDocument();
    // No resumo "Contas a Pagar" e na linha da conta paga
    expect(screen.getAllByText(/−\s*R\$\s*185,50/)).toHaveLength(2);
  });

  it('mostra saldo negativo em vez de zero', async () => {
    prepararApiFalsa([], { saldo: '-30.50' });
    render(<Extrato />);

    expect(await screen.findByText(/=\s*−\s*R\$\s*30,50/)).toBeInTheDocument();
  });

  it('filtra as movimentações ao alternar entre as abas', async () => {
    render(<Extrato />);

    await waitFor(() => {
      expect(screen.getByText('Conta de Luz')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /gastos/i }));

    expect(screen.queryByText('Conta de Luz')).not.toBeInTheDocument();
  });

  it('marca como automático o gasto fixo lançado pelo Vero (RF18)', async () => {
    prepararApiFalsa(
      [
        GASTO,
        ENTRADA,
        transacao({
          id: 'fixo-1',
          tipo: 'saida',
          valor: '900.00',
          data: `${mesAtual()}-05`,
          descricao: 'Aluguel',
          origem: 'recorrente',
        }),
      ],
      { entradas: '3300.00', gastos: '950.00', contas: '185.50' }
    );

    render(<Extrato />);

    expect(await screen.findByText('Aluguel')).toBeInTheDocument();
    // Só o lançamento automático recebe a marca
    expect(screen.getAllByText('Automático')).toHaveLength(1);
    // E continua podendo ser alterado e apagado
    expect(
      screen.getByRole('button', { name: /alterar gasto de aluguel/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /apagar gasto de aluguel/i })
    ).toBeInTheDocument();
  });

  it('pede confirmação e apaga o gasto na API', async () => {
    render(<Extrato />);

    fireEvent.click(
      await screen.findByRole('button', { name: /apagar gasto de mercado/i })
    );
    fireEvent.click(
      screen.getByRole('button', { name: /sim, apagar lançamento/i })
    );

    expect(
      await screen.findByText(/apagado com sucesso do vero/i)
    ).toBeInTheDocument();
    expect(transacoes.excluirTransacao).toHaveBeenCalledWith('gasto-1');
  });

  it('altera valor, data e categoria do gasto (RF10)', async () => {
    render(<Extrato />);

    fireEvent.click(
      await screen.findByRole('button', { name: /alterar gasto de mercado/i })
    );
    expect(screen.getByLabelText(/valor/i)).toHaveValue('50,00');

    fireEvent.change(screen.getByLabelText(/valor/i), {
      target: { value: '45,90' },
    });
    fireEvent.change(screen.getByLabelText(/data/i), {
      target: { value: `${mesAtual()}-03` },
    });
    fireEvent.click(screen.getByRole('radio', { name: /farmácia/i }));
    fireEvent.click(screen.getByRole('button', { name: /salvar alteração/i }));

    expect(
      await screen.findByText(/gasto alterado com sucesso/i)
    ).toBeInTheDocument();
    expect(transacoes.editarTransacao).toHaveBeenCalledWith('gasto-1', {
      valor: '45.90',
      data: `${mesAtual()}-03`,
      categoria_id: 3,
    });
  });

  it('não salva a edição com valor inválido', async () => {
    render(<Extrato />);

    fireEvent.click(
      await screen.findByRole('button', { name: /alterar gasto de mercado/i })
    );
    fireEvent.change(screen.getByLabelText(/valor/i), {
      target: { value: '0' },
    });
    fireEvent.click(screen.getByRole('button', { name: /salvar alteração/i }));

    expect(
      screen.getByText(/digite um valor maior que zero/i)
    ).toBeInTheDocument();
    expect(transacoes.editarTransacao).not.toHaveBeenCalled();
  });

  it('recalcula totais e saldo ao apagar uma conta no Extrato (#190)', async () => {
    vi.mocked(servicos.excluirConta).mockResolvedValueOnce();
    render(<Extrato />);

    fireEvent.click(
      await screen.findByRole('button', {
        name: /apagar conta de conta de luz/i,
      })
    );

    vi.mocked(transacoes.obterSaldoMes).mockResolvedValueOnce({
      mes: mesAtual(),
      entradas: '3300.00',
      gastos: '50.00',
      contas: '0.00',
      saldo: '3250.00',
    });

    fireEvent.click(
      screen.getByRole('button', { name: /sim, apagar lançamento/i })
    );

    await waitFor(() => {
      expect(servicos.excluirConta).toHaveBeenCalledWith('1');
      expect(screen.getByText(/=\s*R\$\s*3\.250,00/)).toBeInTheDocument();
    });
  });

  it('lista apenas contas do mês selecionado e permite navegar entre meses e intervalo de datas (#191, #198)', async () => {
    const [anoStr, mesStr] = mesAtual().split('-');
    const dataAnterior = new Date(Number(anoStr), Number(mesStr) - 2, 15);
    const mesAnterior = `${dataAnterior.getFullYear()}-${String(dataAnterior.getMonth() + 1).padStart(2, '0')}`;

    vi.mocked(servicos.listarContas).mockResolvedValue([
      ...mockContas,
      {
        id: '2',
        descricao: 'Seguro Anual Anterior',
        valor: 500,
        vencimento_em: `${mesAnterior}-15`,
        categoria_id: null,
        status: 'paga',
        pagamento_em: `${mesAnterior}-15T10:00:00`,
        criado_em: `${mesAnterior}-01T10:00:00`,
      },
    ]);

    prepararApiFalsa(
      [
        GASTO,
        ENTRADA,
        transacao({
          id: 'gasto-ant',
          tipo: 'saida',
          valor: '80.00',
          data: `${mesAnterior}-10`,
          categoria_id: 3,
        }),
      ],
      {
        entradas: '3300.00',
        gastos: '50.00',
        contas: '185.50',
        saldo: '3064.50',
      }
    );

    render(<Extrato />);

    await waitFor(() => {
      expect(screen.getByText('Conta de Luz')).toBeInTheDocument();
    });
    // Conta de outro mês não aparece misturada no mês atual (#191)
    expect(screen.queryByText('Seguro Anual Anterior')).not.toBeInTheDocument();

    // Navega para o mês anterior (#198)
    vi.mocked(transacoes.obterSaldoMes).mockResolvedValueOnce({
      mes: mesAnterior,
      entradas: '0.00',
      gastos: '80.00',
      contas: '500.00',
      saldo: '-580.00',
    });
    fireEvent.click(screen.getByRole('button', { name: /mês anterior/i }));

    await waitFor(() => {
      expect(transacoes.obterSaldoMes).toHaveBeenCalledWith(mesAnterior);
      expect(screen.getByText('Seguro Anual Anterior')).toBeInTheDocument();
      expect(screen.getByText('Farmácia')).toBeInTheDocument();
      expect(screen.queryByText('Conta de Luz')).not.toBeInTheDocument();
    });

    // Filtra por intervalo de datas pegando ambos os meses (#198)
    fireEvent.click(screen.getByRole('button', { name: /por datas/i }));
    fireEvent.change(screen.getByLabelText(/data inicial/i), {
      target: { value: `${mesAnterior}-01` },
    });
    fireEvent.change(screen.getByLabelText(/data final/i), {
      target: { value: `${mesAtual()}-28` },
    });

    await waitFor(() => {
      expect(screen.getByText('Seguro Anual Anterior')).toBeInTheDocument();
      expect(screen.getByText('Conta de Luz')).toBeInTheDocument();
      expect(screen.getByText('Mercado')).toBeInTheDocument();
    });
  });

  it('recarrega contas ao receber evento em tempo real no Extrato (#196)', async () => {
    class WebSocketFalso {
      static instancia: WebSocketFalso | null = null;
      onopen: (() => void) | null = null;
      onmessage: ((e: MessageEvent) => void) | null = null;
      onclose: (() => void) | null = null;
      onerror: (() => void) | null = null;
      send = vi.fn();
      close = vi.fn();
      constructor() {
        WebSocketFalso.instancia = this;
      }
    }
    vi.stubGlobal('WebSocket', WebSocketFalso);
    localStorage.setItem('vero_token', 'token-teste');

    render(<Extrato />);
    await screen.findByText('Conta de Luz');

    const chamadasAntes = vi.mocked(servicos.listarContas).mock.calls.length;
    WebSocketFalso.instancia?.onmessage?.(
      new MessageEvent('message', {
        data: JSON.stringify({
          tipo: 'conta_atualizada',
          dados: { id: '1', status: 'paga', pagamento_em: null },
        }),
      })
    );

    await waitFor(() => {
      expect(
        vi.mocked(servicos.listarContas).mock.calls.length
      ).toBeGreaterThan(chamadasAntes);
    });

    localStorage.removeItem('vero_token');
    vi.unstubAllGlobals();
  });
});
