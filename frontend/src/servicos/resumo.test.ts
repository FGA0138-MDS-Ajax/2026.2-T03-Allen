import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { baixarResumo, nomeDoArquivo } from './resumo';
import { ErroApi, obterToken, salvarToken } from './api';

const arquivo = (nome: string | null, status = 200) =>
  new Response(new Blob(['%PDF-1.4']), {
    status,
    headers: nome
      ? { 'Content-Disposition': `attachment; filename="${nome}"` }
      : {},
  });

const erro = (status: number, detail: string) =>
  new Response(JSON.stringify({ detail }), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  });

describe('exportar resumo do mês (RF38)', () => {
  let cliques: string[];

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    salvarToken('token-123');
    cliques = [];
    URL.createObjectURL = vi.fn(() => 'blob:resumo');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      cliques.push(this.download);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('baixa o PDF autenticado com o nome que o servidor sugere', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(arquivo('vero-resumo-2026-11.pdf'));

    await expect(baixarResumo('2026-11', 'pdf')).resolves.toBe(
      'vero-resumo-2026-11.pdf'
    );

    const [url, opcoes] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(
      /\/api\/v1\/resumo\/exportar\?mes=2026-11&formato=pdf$/
    );
    expect(new Headers(opcoes?.headers).get('Authorization')).toBe(
      'Bearer token-123'
    );
    expect(cliques).toEqual(['vero-resumo-2026-11.pdf']);
  });

  it('monta o mesmo nome quando o cabeçalho não chega', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(arquivo(null));

    await expect(baixarResumo('2026-10', 'csv')).resolves.toBe(
      'vero-resumo-2026-10.csv'
    );
    expect(cliques).toEqual(['vero-resumo-2026-10.csv']);
  });

  it('traz a mensagem simples da API quando ela recusa', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      erro(422, 'O mês não está certo. Escreva assim: 2026-11.')
    );

    const falha = await baixarResumo('2026-13', 'pdf').catch((e: unknown) => e);

    expect(falha).toBeInstanceOf(ErroApi);
    expect((falha as ErroApi).detalhe).toMatch(/o mês não está certo/i);
    expect(cliques).toEqual([]);
  });

  it('explica quando não há internet', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('rede'));

    await expect(baixarResumo('2026-11', 'pdf')).rejects.toThrow(/internet/i);
  });

  it('encerra a sessão vencida', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      erro(401, 'Sua sessão terminou. Entre de novo.')
    );

    await expect(baixarResumo('2026-11', 'pdf')).rejects.toThrow(/sessão/i);
    expect(obterToken()).toBeNull();
  });

  it('lê o nome do arquivo com ou sem aspas', () => {
    expect(
      nomeDoArquivo(
        'attachment; filename=vero-resumo-2026-09.csv',
        '2026-09',
        'csv'
      )
    ).toBe('vero-resumo-2026-09.csv');
    expect(nomeDoArquivo(null, '2026-09', 'pdf')).toBe(
      'vero-resumo-2026-09.pdf'
    );
  });
});
