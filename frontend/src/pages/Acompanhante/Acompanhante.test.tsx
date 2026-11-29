import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Acompanhante } from './Acompanhante';
import * as servicos from '../../servicos';

const navegarMock = vi.fn();

vi.mock('../../servicos', () => ({
  estaAutenticado: vi.fn(),
  listarAcompanhantes: vi.fn(),
  listarConvitesRecebidos: vi.fn(),
  convidarAcompanhante: vi.fn(),
  revogarAcessoAcompanhante: vi.fn(),
  aceitarConviteTitular: vi.fn(),
  entrarComoAcompanhante: vi.fn(),
  obterTitularAtivo: vi.fn(),
  voltarParaMinhaConta: vi.fn(),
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

vi.mock('../../router', () => ({
  useNavegacao: () => ({
    navegar: navegarMock,
    rota: '/acompanhante',
  }),
}));

describe('Página Acompanhante (RF06 / #175)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(servicos.estaAutenticado).mockReturnValue(true);
    vi.mocked(servicos.obterTitularAtivo).mockReturnValue(null);
    vi.mocked(servicos.listarAcompanhantes).mockResolvedValue([
      {
        id: 'acomp-1',
        usuario: 'Carlos Filho',
        data_convite: '2026-11-28T10:00:00Z',
        pode_editar: true,
        data_aceite: '2026-11-28T11:00:00Z',
      },
    ]);
    vi.mocked(servicos.listarConvitesRecebidos).mockResolvedValue([
      {
        id_titular: 'tit-1',
        nome_titular: 'Dona Lurdes',
        status: 'pendente',
        data_convite: '2026-11-28T12:00:00Z',
      },
      {
        id_titular: 'tit-2',
        nome_titular: 'Seu José',
        status: 'autorizado',
        data_convite: '2026-11-27T09:00:00Z',
      },
    ]);
  });

  it('renderiza título principal, acompanhantes autorizados e convites recebidos', async () => {
    render(<Acompanhante />);

    expect(
      screen.getByRole('heading', { level: 1, name: /Acompanhante familiar/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Carlos Filho')).toBeInTheDocument();
      expect(screen.getByText('Dona Lurdes')).toBeInTheDocument();
      expect(screen.getByText('Seu José')).toBeInTheDocument();
    });
  });

  it('envia convite pelo número de celular com validação', async () => {
    vi.mocked(servicos.convidarAcompanhante).mockResolvedValueOnce({
      status: 'convite_enviado',
      convite_id: 'acomp-2',
      mensagem: 'Convite enviado para Ana.',
    });

    render(<Acompanhante />);

    const campo = screen.getByLabelText(/Celular do familiar/i);
    fireEvent.change(campo, { target: { value: '61988887777' } });
    fireEvent.click(screen.getByRole('button', { name: /Enviar convite/i }));

    await waitFor(() => {
      expect(servicos.convidarAcompanhante).toHaveBeenCalledWith(
        '(61) 98888-7777'
      );
      expect(screen.getByText('Convite enviado para Ana.')).toBeInTheDocument();
    });
  });

  it('exige confirmação no modal antes de revogar acesso de um acompanhante', async () => {
    vi.mocked(servicos.revogarAcessoAcompanhante).mockResolvedValueOnce({
      status: 'revogado',
      mensagem: 'Acesso revogado com sucesso.',
    });

    render(<Acompanhante />);

    await waitFor(() => {
      expect(screen.getByText('Carlos Filho')).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: /Revogar acesso de Carlos Filho/i })
    );

    expect(
      screen.getByRole('dialog', {
        name: /Tem certeza que deseja revogar o acesso/i,
      })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Sim, revogar acesso/i })
    );

    await waitFor(() => {
      expect(servicos.revogarAcessoAcompanhante).toHaveBeenCalledWith(
        'acomp-1'
      );
      expect(
        screen.getByText('Acesso revogado com sucesso.')
      ).toBeInTheDocument();
    });
  });

  it('permite aceitar convite pendente e acessar a conta de um titular autorizado', async () => {
    vi.mocked(servicos.aceitarConviteTitular).mockResolvedValueOnce({
      status: 'acesso_liberado',
      mensagem: 'Seu acesso ao perfil foi liberado.',
    });
    vi.mocked(servicos.entrarComoAcompanhante).mockResolvedValueOnce({
      access_token: 'tok-tit-2',
      token_type: 'bearer',
      expira_em: 3600,
    });

    render(<Acompanhante />);

    await waitFor(() => {
      expect(screen.getByText('Dona Lurdes')).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: /Autorizar e aceitar convite/i })
    );

    await waitFor(() => {
      expect(servicos.aceitarConviteTitular).toHaveBeenCalledWith('tit-1');
    });

    fireEvent.click(
      screen.getByRole('button', { name: /Acessar conta de Seu José/i })
    );

    await waitFor(() => {
      expect(servicos.entrarComoAcompanhante).toHaveBeenCalledWith(
        'tit-2',
        'Seu José'
      );
      expect(navegarMock).toHaveBeenCalledWith('/inicio');
    });
  });
});
