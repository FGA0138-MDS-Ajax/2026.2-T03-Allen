import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  cadastrarInvestimento,
  editarInvestimento,
  listarInvestimentos,
} from './investimentos';
import { ErroApi, salvarToken } from './api';

const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

describe('serviço de investimentos (RF35)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    salvarToken('token-123');
  });

  it('lista os investimentos da pessoa logada', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(resposta([]));

    await expect(listarInvestimentos()).resolves.toEqual([]);
    const [url, opcoes] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/v1\/investimentos$/);
    expect(new Headers(opcoes?.headers).get('Authorization')).toBe(
      'Bearer token-123'
    );
  });

  it('envia os campos no formato da API', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(resposta({ id: 'inv-1' }, 201));

    await cadastrarInvestimento({
      tipo: 'cdb',
      nome: '  CDB do Inter ',
      instituicao: ' ',
      centavos: 150050,
      aplicadoEm: '2026-11-01',
      indexador: 'prefixado',
      taxa: 12.5,
      liquidezDiaria: false,
    });

    const [, opcoes] = fetchMock.mock.calls[0];
    expect(opcoes?.method).toBe('POST');
    expect(JSON.parse(opcoes?.body as string)).toEqual({
      tipo: 'cdb',
      nome: 'CDB do Inter',
      instituicao: null,
      valor_aplicado: '1500.50',
      aplicado_em: '2026-11-01',
      vence_em: null,
      indexador: 'prefixado',
      taxa: '12.50',
      liquidez_diaria: false,
    });
  });

  it('traz o motivo de cada campo quando a API recusa', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      resposta(
        {
          detail: 'Alguns dados não estão certos. Confira e tente de novo.',
          erros: [{ campo: 'taxa', mensagem: 'Taxa fora do limite.' }],
        },
        422
      )
    );

    const erro = await cadastrarInvestimento({
      tipo: 'cdb',
      nome: 'CDB',
      centavos: 100,
      aplicadoEm: '2026-11-01',
      indexador: 'cdi',
      taxa: 500,
      liquidezDiaria: false,
    }).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect((erro as ErroApi).erros).toEqual([
      { campo: 'taxa', mensagem: 'Taxa fora do limite.' },
    ]);
  });

  it('corrige um investimento com PATCH, apagando vencimento vazio (#207)', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(resposta({ id: 'inv-1' }));

    await editarInvestimento('inv-1', {
      tipo: 'renda_fixa',
      nome: 'Tesouro',
      instituicao: '',
      centavos: 120000,
      aplicadoEm: '2026-05-02',
      indexador: 'cdi',
      taxa: 100,
      liquidezDiaria: true,
    });

    const [url, opcoes] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/v1\/investimentos\/inv-1$/);
    expect(opcoes?.method).toBe('PATCH');
    expect(JSON.parse(opcoes?.body as string)).toEqual({
      tipo: 'renda_fixa',
      nome: 'Tesouro',
      instituicao: null,
      valor_aplicado: '1200.00',
      aplicado_em: '2026-05-02',
      vence_em: null,
      indexador: 'cdi',
      taxa: '100.00',
      liquidez_diaria: true,
    });
  });
});
