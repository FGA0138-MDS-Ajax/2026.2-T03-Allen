/**
 * Exportar o resumo das finanças do mês em PDF ou CSV (RF38).
 *
 * Rota da API: GET /api/v1/resumo/exportar?mes=AAAA-MM&formato=pdf|csv
 */

import { ErroApi, limparSessao, obterToken } from './api';

export type FormatoResumo = 'pdf' | 'csv';

const MENSAGEM_SEM_CONEXAO =
  'Não foi possível baixar o resumo. Verifique a internet e tente de novo.';
const MENSAGEM_FALHA =
  'Não foi possível preparar o arquivo agora. Tente de novo em instantes.';

/**
 * Nome do arquivo: o que o servidor sugere (vero-resumo-AAAA-MM.pdf), ou o mesmo
 * nome montado aqui quando o cabeçalho não chega.
 */
export function nomeDoArquivo(
  contentDisposition: string | null,
  mes: string,
  formato: FormatoResumo
): string {
  const achado = contentDisposition?.match(/filename="?([^";]+)"?/i);
  return achado?.[1]?.trim() || `vero-resumo-${mes}.${formato}`;
}

/** Entrega o arquivo ao navegador, que salva na pasta de downloads. */
function salvarNoAparelho(conteudo: Blob, nome: string): void {
  const url = URL.createObjectURL(conteudo);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Dá tempo do navegador começar o download antes de liberar o arquivo
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Baixa o resumo do mês (AAAA-MM) e devolve o nome do arquivo salvo. */
export async function baixarResumo(
  mes: string,
  formato: FormatoResumo
): Promise<string> {
  const parametros = new URLSearchParams({ mes, formato });
  const url = `${import.meta.env.VITE_API_URL || ''}/api/v1/resumo/exportar?${parametros}`;
  const token = obterToken();

  let resposta: Response;
  try {
    resposta = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new ErroApi(0, MENSAGEM_SEM_CONEXAO);
  }

  if (!resposta.ok) {
    let mensagem = MENSAGEM_FALHA;
    try {
      const corpo = await resposta.json();
      if (typeof corpo?.detail === 'string') mensagem = corpo.detail;
    } catch {
      // Resposta sem JSON: fica a mensagem padrão
    }
    if (resposta.status === 401) limparSessao();
    throw new ErroApi(resposta.status, mensagem);
  }

  const nome = nomeDoArquivo(
    resposta.headers.get('Content-Disposition'),
    mes,
    formato
  );
  salvarNoAparelho(await resposta.blob(), nome);
  return nome;
}
