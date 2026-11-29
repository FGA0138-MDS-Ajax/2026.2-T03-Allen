import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  aceitarConviteTitular,
  convidarAcompanhante,
  entrarComoAcompanhante,
  limparEstadoAcompanhante,
  listarAcompanhantes,
  listarConvitesRecebidos,
  obterTitularAtivo,
  revogarAcessoAcompanhante,
  voltarParaMinhaConta,
} from './acompanhante';
import { obterToken, salvarToken } from './api';

describe('Serviço de Acompanhante (RF06 / #175)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    salvarToken('token-proprio-123');
  });

  it('envia convite normalizando apenas os dígitos do celular', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: 'convite_enviado',
          convite_id: 'u-2',
          mensagem: 'Convite enviado para Maria.',
        }),
        { status: 201 }
      )
    );

    const res = await convidarAcompanhante('(61) 99999-8888');
    expect(res.mensagem).toBe('Convite enviado para Maria.');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/auth/convidar-acompanhante',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ telefone: '61999998888' }),
      })
    );
  });

  it('lista acompanhantes, convites recebidos, aceita e revoga acesso', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'a-1',
              usuario: 'Carlos',
              data_convite: '2026-11-28T10:00:00Z',
              pode_editar: true,
              data_aceite: '2026-11-28T10:05:00Z',
            },
          ]),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id_titular: 't-1',
              nome_titular: 'Dona Maria',
              status: 'pendente',
              data_convite: '2026-11-28T11:00:00Z',
            },
          ]),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 'acesso_liberado',
            mensagem: 'Seu acesso ao perfil foi liberado.',
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 'revogado',
            mensagem: 'Acesso revogado com sucesso.',
          }),
          { status: 200 }
        )
      );

    const acompanhantes = await listarAcompanhantes();
    expect(acompanhantes).toHaveLength(1);
    expect(acompanhantes[0].usuario).toBe('Carlos');

    const convites = await listarConvitesRecebidos();
    expect(convites[0].nome_titular).toBe('Dona Maria');

    const aceite = await aceitarConviteTitular('t-1');
    expect(aceite.status).toBe('acesso_liberado');

    const rev = await revogarAcessoAcompanhante('a-1');
    expect(rev.status).toBe('revogado');
  });

  it('alterna para a conta do titular preservando o token próprio e permite voltar', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          access_token: 'token-acompanhando-maria',
          token_type: 'bearer',
          expira_em: 3600,
        }),
        { status: 200 }
      )
    );

    await entrarComoAcompanhante('t-1', 'Dona Maria');

    expect(obterToken()).toBe('token-acompanhando-maria');
    expect(obterTitularAtivo()).toEqual({ id: 't-1', nome: 'Dona Maria' });

    const voltou = voltarParaMinhaConta();
    expect(voltou).toBe(true);
    expect(obterToken()).toBe('token-proprio-123');
    expect(obterTitularAtivo()).toBeNull();

    limparEstadoAcompanhante();
    expect(obterTitularAtivo()).toBeNull();
  });
});
