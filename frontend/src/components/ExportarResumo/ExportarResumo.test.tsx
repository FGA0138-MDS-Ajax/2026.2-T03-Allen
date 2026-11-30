import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ExportarResumo } from './ExportarResumo';
import { mesesParaEscolher } from '../../utils/meses';
import { baixarResumo } from '../../servicos/resumo';
import { ErroApi } from '../../servicos/api';

vi.mock('../../servicos/resumo', () => ({ baixarResumo: vi.fn() }));

const mesAtual = mesesParaEscolher()[0];

describe('Baixar resumo do mês (RF38)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lista os últimos 12 meses, começando pelo atual', () => {
    const meses = mesesParaEscolher(new Date(2026, 0, 15));
    expect(meses).toHaveLength(12);
    expect(meses[0]).toEqual({ valor: '2026-01', nome: 'janeiro de 2026' });
    expect(meses[1].valor).toBe('2025-12');
    expect(meses[11].valor).toBe('2025-02');
  });

  it('baixa o PDF do mês atual e avisa que deu certo', async () => {
    vi.mocked(baixarResumo).mockResolvedValue(
      `vero-resumo-${mesAtual.valor}.pdf`
    );
    render(<ExportarResumo />);

    expect(screen.getByLabelText(/mês do resumo/i)).toHaveValue(mesAtual.valor);
    fireEvent.click(screen.getByRole('button', { name: /baixar em pdf/i }));

    expect(
      await screen.findByText(/foi salvo nos downloads/i)
    ).toBeInTheDocument();
    expect(baixarResumo).toHaveBeenCalledWith(mesAtual.valor, 'pdf');
  });

  it('baixa a planilha do mês escolhido', async () => {
    const meses = mesesParaEscolher();
    vi.mocked(baixarResumo).mockResolvedValue('vero-resumo.csv');
    render(<ExportarResumo />);

    fireEvent.change(screen.getByLabelText(/mês do resumo/i), {
      target: { value: meses[2].valor },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /baixar em planilha/i })
    );

    expect(await screen.findByText(/pronto!/i)).toBeInTheDocument();
    expect(baixarResumo).toHaveBeenCalledWith(meses[2].valor, 'csv');
  });

  it('mostra que está preparando e não deixa baixar duas vezes', async () => {
    let terminar: (nome: string) => void = () => {};
    vi.mocked(baixarResumo).mockReturnValue(
      new Promise((resolve) => {
        terminar = resolve;
      })
    );
    render(<ExportarResumo />);

    fireEvent.click(screen.getByRole('button', { name: /baixar em pdf/i }));

    expect(
      await screen.findByText(/preparando o arquivo/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /baixar em planilha/i })
    ).toBeDisabled();
    terminar('vero-resumo.pdf');
    expect(await screen.findByText(/pronto!/i)).toBeInTheDocument();
    expect(baixarResumo).toHaveBeenCalledTimes(1);
  });

  it('explica o erro em linguagem simples', async () => {
    vi.mocked(baixarResumo).mockRejectedValue(
      new ErroApi(
        0,
        'Não foi possível baixar o resumo. Verifique a internet e tente de novo.'
      )
    );
    render(<ExportarResumo />);

    fireEvent.click(screen.getByRole('button', { name: /baixar em pdf/i }));

    expect(
      await screen.findByText(/verifique a internet/i)
    ).toBeInTheDocument();
  });
});
