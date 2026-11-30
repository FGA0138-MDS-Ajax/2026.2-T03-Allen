import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SeletorPeriodo } from './SeletorPeriodo';
import {
  FiltroPeriodo,
  deslocarMes,
  dataNoPeriodo,
  intervaloInvalido,
} from './periodo';

describe('SeletorPeriodo (#198)', () => {
  it('navega entre meses e exibe atalho para voltar ao mês atual', () => {
    const aoAlterar = vi.fn();
    const valor: FiltroPeriodo = {
      modo: 'mes',
      mes: '2026-10',
      dataInicio: '',
      dataFim: '',
    };

    render(
      <SeletorPeriodo valor={valor} aoAlterar={aoAlterar} mesAtual="2026-11" />
    );

    expect(screen.getByText('Outubro de 2026')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /mês anterior/i }));
    expect(aoAlterar).toHaveBeenCalledWith({ ...valor, mes: '2026-09' });

    fireEvent.click(screen.getByRole('button', { name: /próximo mês/i }));
    expect(aoAlterar).toHaveBeenCalledWith({ ...valor, mes: '2026-11' });

    fireEvent.click(
      screen.getByRole('button', { name: /voltar para este mês/i })
    );
    expect(aoAlterar).toHaveBeenCalledWith({ ...valor, mes: '2026-11' });
  });

  it('permite filtrar por intervalo de datas e avisa quando o intervalo é inválido', () => {
    const aoAlterar = vi.fn();
    const valor: FiltroPeriodo = {
      modo: 'datas',
      mes: '2026-11',
      dataInicio: '2026-11-20',
      dataFim: '2026-11-10',
    };

    render(
      <SeletorPeriodo
        valor={valor}
        aoAlterar={aoAlterar}
        mesAtual="2026-11"
        permitirTodos
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      /data inicial não pode ser depois da data final/i
    );

    fireEvent.click(screen.getByRole('button', { name: /limpar datas/i }));
    expect(aoAlterar).toHaveBeenCalledWith({
      ...valor,
      dataInicio: '',
      dataFim: '',
    });

    fireEvent.click(screen.getByRole('button', { name: /todos os meses/i }));
    expect(aoAlterar).toHaveBeenCalledWith({ ...valor, modo: 'todos' });
  });

  it('calcula deslocarMes, dataNoPeriodo e intervaloInvalido corretamente', () => {
    expect(deslocarMes('2026-01', -1)).toBe('2025-12');
    expect(deslocarMes('2026-12', 1)).toBe('2027-01');

    const porMes: FiltroPeriodo = {
      modo: 'mes',
      mes: '2026-11',
      dataInicio: '',
      dataFim: '',
    };
    expect(dataNoPeriodo('2026-11-15', porMes)).toBe(true);
    expect(dataNoPeriodo('2026-10-15', porMes)).toBe(false);

    const porDatas: FiltroPeriodo = {
      modo: 'datas',
      mes: '2026-11',
      dataInicio: '2026-10-15',
      dataFim: '2026-11-10',
    };
    expect(dataNoPeriodo('2026-10-20', porDatas)).toBe(true);
    expect(dataNoPeriodo('2026-11-11', porDatas)).toBe(false);
    expect(intervaloInvalido(porDatas)).toBe(false);

    const invalido: FiltroPeriodo = {
      ...porDatas,
      dataInicio: '2026-11-20',
      dataFim: '2026-11-10',
    };
    expect(intervaloInvalido(invalido)).toBe(true);
    expect(dataNoPeriodo('2026-11-15', invalido)).toBe(false);
  });
});
