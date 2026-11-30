import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Investimentos } from './Investimentos';
import * as servicos from '../../servicos';

vi.mock('../../servicos', async (original) => ({
  ...(await original<typeof import('../../servicos')>()),
  listarInvestimentos: vi.fn(),
  cadastrarInvestimento: vi.fn(),
  editarInvestimento: vi.fn(),
}));

vi.mock('../../router', () => ({
  useNavegacao: () => ({ navegar: vi.fn(), rota: '/investimentos' }),
}));

const CDB: servicos.InvestimentoSaida = {
  id: 'inv-1',
  tipo: 'cdb',
  nome: 'CDB do Banco do Brasil',
  instituicao: 'Banco do Brasil',
  valor_aplicado: '1500.00',
  aplicado_em: '2026-10-10',
  vence_em: '2028-10-10',
  indexador: 'cdi',
  taxa: '110.00',
  liquidez_diaria: true,
  criado_em: '2026-10-10T12:00:00Z',
};

const TESOURO: servicos.InvestimentoSaida = {
  id: 'inv-2',
  tipo: 'renda_fixa',
  nome: 'Tesouro Prefixado',
  instituicao: null,
  valor_aplicado: '500.50',
  aplicado_em: '2026-09-01',
  vence_em: null,
  indexador: 'prefixado',
  taxa: '12.50',
  liquidez_diaria: false,
  criado_em: '2026-09-01T12:00:00Z',
};

const preencher = (rotulo: RegExp, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), {
    target: { value: valor },
  });

const guardar = () =>
  fireEvent.click(
    screen.getByRole('button', { name: /guardar investimento/i })
  );

describe('Página Investimentos (RF35)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(servicos.listarInvestimentos).mockResolvedValue([CDB, TESOURO]);
  });

  it('mostra a lista com o total aplicado e os dados de cada investimento', async () => {
    render(<Investimentos />);

    expect(
      screen.getByRole('heading', { level: 1, name: /investimentos/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByText('CDB do Banco do Brasil')
    ).toBeInTheDocument();
    expect(screen.getByText('Tesouro Prefixado')).toBeInTheDocument();
    expect(screen.getByText(/R\$\s2\.000,50/)).toBeInTheDocument();
    expect(screen.getByText('Rende 110% do CDI')).toBeInTheDocument();
    expect(screen.getByText('Rende 12,5% ao ano')).toBeInTheDocument();
    expect(
      screen.getByText('O dinheiro volta em 10/10/2028')
    ).toBeInTheDocument();
    expect(screen.getByText('Sem data para acabar')).toBeInTheDocument();
    expect(
      screen.getByText('Pode tirar o dinheiro a qualquer dia')
    ).toBeInTheDocument();
  });

  it('explica o que fazer quando ainda não há investimentos', async () => {
    vi.mocked(servicos.listarInvestimentos).mockResolvedValue([]);

    render(<Investimentos />);

    expect(
      await screen.findByText(/ainda não anotou nenhum investimento/i)
    ).toBeInTheDocument();
  });

  it('mostra as mesmas mensagens da API sem enviar dados errados', async () => {
    render(<Investimentos />);
    await screen.findByText('CDB do Banco do Brasil');

    guardar();

    expect(
      await screen.findByText(/falta o nome do investimento/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/o valor aplicado precisa ser maior que zero/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /a porcentagem do cdi precisa ser mais que 0% e até 300%/i
      )
    ).toBeInTheDocument();
    expect(servicos.cadastrarInvestimento).not.toHaveBeenCalled();
  });

  it('não aceita vencimento antes da aplicação nem taxa por ano acima de 100%', async () => {
    render(<Investimentos />);
    await screen.findByText('CDB do Banco do Brasil');

    preencher(/nome do investimento/i, 'CDB do Inter');
    preencher(/valor aplicado/i, '1.000,00');
    preencher(/dia em que você aplicou/i, '2026-10-10');
    preencher(/dia em que o dinheiro volta/i, '2026-10-01');
    fireEvent.click(screen.getByLabelText(/taxa por ano/i));
    preencher(/quanto rende por ano/i, '150');
    guardar();

    expect(
      await screen.findByText(/precisa ser depois do dia em que você aplicou/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /quanto rende por ano precisa ser mais que 0% e até 100%/i
      )
    ).toBeInTheDocument();
    expect(servicos.cadastrarInvestimento).not.toHaveBeenCalled();
  });

  it('guarda o investimento e atualiza a lista', async () => {
    vi.mocked(servicos.cadastrarInvestimento).mockResolvedValue({
      ...TESOURO,
      id: 'inv-3',
      nome: 'LCI da Caixa',
    });

    render(<Investimentos />);
    await screen.findByText('CDB do Banco do Brasil');

    fireEvent.click(screen.getByLabelText(/outra renda fixa/i));
    preencher(/nome do investimento/i, 'LCI da Caixa');
    preencher(/banco ou corretora/i, 'Caixa');
    preencher(/valor aplicado/i, '2.500,75');
    preencher(/dia em que você aplicou/i, '2026-11-01');
    preencher(/dia em que o dinheiro volta/i, '2027-11-01');
    preencher(/porcentagem do cdi \(%\)/i, '95,5');
    fireEvent.click(screen.getByLabelText(/tirar o dinheiro a qualquer dia/i));
    guardar();

    expect(
      await screen.findByText(/"LCI da Caixa" guardado no Vero/i)
    ).toBeInTheDocument();
    expect(servicos.cadastrarInvestimento).toHaveBeenCalledWith({
      tipo: 'renda_fixa',
      nome: 'LCI da Caixa',
      instituicao: 'Caixa',
      centavos: 250075,
      aplicadoEm: '2026-11-01',
      venceEm: '2027-11-01',
      indexador: 'cdi',
      taxa: 95.5,
      liquidezDiaria: true,
    });
    // Recarrega a lista e limpa o formulário
    await waitFor(() =>
      expect(servicos.listarInvestimentos).toHaveBeenCalledTimes(2)
    );
    expect(screen.getByLabelText(/nome do investimento/i)).toHaveValue('');
  });

  it('mostra no campo certo o motivo que a API devolveu', async () => {
    vi.mocked(servicos.cadastrarInvestimento).mockRejectedValue(
      new servicos.ErroApi(
        422,
        'Alguns dados não estão certos. Confira e tente de novo.',
        [
          {
            campo: 'aplicado_em',
            mensagem:
              'O dia em que você aplicou ainda não chegou. Use hoje ou um dia antes.',
          },
        ]
      )
    );

    render(<Investimentos />);
    await screen.findByText('CDB do Banco do Brasil');

    preencher(/nome do investimento/i, 'CDB do Inter');
    preencher(/valor aplicado/i, '100');
    preencher(/porcentagem do cdi \(%\)/i, '100');
    guardar();

    expect(
      await screen.findByText(/o dia em que você aplicou ainda não chegou/i)
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/dia em que você aplicou/i)).toHaveAttribute(
      'aria-invalid',
      'true'
    );
  });

  it('avisa quando não consegue carregar a lista', async () => {
    vi.mocked(servicos.listarInvestimentos).mockRejectedValue(
      new servicos.ErroApi(0, 'Não foi possível conectar ao servidor.')
    );

    render(<Investimentos />);

    expect(
      await screen.findByText(/não foi possível conectar ao servidor/i)
    ).toBeInTheDocument();
  });

  describe('editar (#207)', () => {
    const editar = async () => {
      render(<Investimentos />);
      fireEvent.click(
        await screen.findByRole('button', {
          name: 'Editar: CDB do Banco do Brasil',
        })
      );
    };

    it('abre o formulário com os dados do investimento', async () => {
      await editar();

      expect(
        screen.getByRole('heading', { name: /editar investimento/i })
      ).toHaveFocus();
      expect(screen.getByLabelText(/nome do investimento/i)).toHaveValue(
        'CDB do Banco do Brasil'
      );
      expect(screen.getByLabelText(/banco ou corretora/i)).toHaveValue(
        'Banco do Brasil'
      );
      expect(screen.getByLabelText(/valor aplicado/i)).toHaveValue('1.500,00');
      expect(screen.getByLabelText(/dia em que você aplicou/i)).toHaveValue(
        '2026-10-10'
      );
      expect(screen.getByLabelText(/dia em que o dinheiro volta/i)).toHaveValue(
        '2028-10-10'
      );
      expect(screen.getByLabelText(/porcentagem do cdi \(%\)/i)).toHaveValue(
        '110'
      );
      expect(
        screen.getByLabelText(/tirar o dinheiro a qualquer dia/i)
      ).toBeChecked();
    });

    it('salva a alteração e atualiza a lista e o total', async () => {
      vi.mocked(servicos.editarInvestimento).mockResolvedValue({
        ...CDB,
        valor_aplicado: '2000.00',
      });
      await editar();
      // Depois de salvar, a API devolve o valor novo
      vi.mocked(servicos.listarInvestimentos).mockResolvedValue([
        { ...CDB, valor_aplicado: '2000.00' },
        TESOURO,
      ]);

      preencher(/valor aplicado/i, '2.000,00');
      preencher(/dia em que o dinheiro volta/i, '');
      fireEvent.click(
        screen.getByRole('button', { name: /salvar alteração/i })
      );

      expect(
        await screen.findByText(/"CDB do Banco do Brasil" alterado no Vero/i)
      ).toBeInTheDocument();
      expect(servicos.editarInvestimento).toHaveBeenCalledWith('inv-1', {
        tipo: 'cdb',
        nome: 'CDB do Banco do Brasil',
        instituicao: 'Banco do Brasil',
        centavos: 200000,
        aplicadoEm: '2026-10-10',
        venceEm: undefined,
        indexador: 'cdi',
        taxa: 110,
        liquidezDiaria: true,
      });
      expect(servicos.cadastrarInvestimento).not.toHaveBeenCalled();
      expect(await screen.findByText(/R\$\s2\.500,50/)).toBeInTheDocument();
      // O formulário volta a ser de cadastro
      expect(
        screen.getByRole('heading', { name: /anotar um investimento/i })
      ).toBeInTheDocument();
    });

    it('cancelar volta ao cadastro sem salvar', async () => {
      await editar();

      fireEvent.click(screen.getByRole('button', { name: /^cancelar$/i }));

      expect(
        screen.getByRole('heading', { name: /anotar um investimento/i })
      ).toBeInTheDocument();
      expect(screen.getByLabelText(/nome do investimento/i)).toHaveValue('');
      expect(servicos.editarInvestimento).not.toHaveBeenCalled();
    });

    it('valida antes de enviar, com as mesmas mensagens do cadastro', async () => {
      await editar();

      preencher(/dia em que o dinheiro volta/i, '2026-10-01');
      fireEvent.click(
        screen.getByRole('button', { name: /salvar alteração/i })
      );

      expect(
        await screen.findByText(
          /precisa ser depois do dia em que você aplicou/i
        )
      ).toBeInTheDocument();
      expect(servicos.editarInvestimento).not.toHaveBeenCalled();
    });

    it('mostra no campo o motivo que a API devolveu', async () => {
      vi.mocked(servicos.editarInvestimento).mockRejectedValue(
        new servicos.ErroApi(
          422,
          'Alguns dados não estão certos. Confira e tente de novo.',
          [{ campo: 'nome', mensagem: 'Falta o nome do investimento.' }]
        )
      );
      await editar();

      fireEvent.click(
        screen.getByRole('button', { name: /salvar alteração/i })
      );

      expect(
        await screen.findByText('Falta o nome do investimento.')
      ).toBeInTheDocument();
      expect(screen.getByLabelText(/nome do investimento/i)).toHaveAttribute(
        'aria-invalid',
        'true'
      );
      // Continua no modo de edição
      expect(
        screen.getByRole('heading', { name: /editar investimento/i })
      ).toBeInTheDocument();
    });
  });
});
