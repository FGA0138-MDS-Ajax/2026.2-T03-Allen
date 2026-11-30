/**
 * Cliente HTTP base para comunicação com o backend FastAPI do Vero.
 */

/** Campo que a API recusou, com o motivo em linguagem simples (erro 422). */
export interface ErroCampo {
  campo: string;
  mensagem: string;
}

export class ErroApi extends Error {
  public status: number;
  public detalhe: string;
  public erros: ErroCampo[];

  constructor(status: number, detalhe: string, erros: ErroCampo[] = []) {
    super(detalhe);
    this.name = 'ErroApi';
    this.status = status;
    this.detalhe = detalhe;
    this.erros = erros;
  }
}

const CHAVE_TOKEN = 'vero_token';
const CHAVE_SESSAO = 'vero_sessao_ativa';

export const obterToken = (): string | null => {
  return localStorage.getItem(CHAVE_TOKEN);
};

const flagsCookie = (): string => {
  const seguro =
    typeof window !== 'undefined' && window.location?.protocol === 'https:'
      ? '; Secure'
      : '';
  return `path=/; SameSite=Lax${seguro}`;
};

export const salvarToken = (token: string): void => {
  localStorage.setItem(CHAVE_TOKEN, token);
  localStorage.setItem(CHAVE_SESSAO, 'true');
  document.cookie = `vero_session=true; ${flagsCookie()}; max-age=604800`;
};

export const limparSessao = (): void => {
  localStorage.removeItem(CHAVE_TOKEN);
  localStorage.removeItem(CHAVE_SESSAO);
  localStorage.removeItem('vero_token_proprio');
  localStorage.removeItem('vero_titular_ativo');
  try {
    sessionStorage.removeItem('vero_token_proprio');
    sessionStorage.removeItem('vero_titular_ativo');
  } catch {
    // Ignora storage indisponível
  }
  document.cookie = `vero_session=; ${flagsCookie()}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
};

export const estaAutenticado = (): boolean => {
  return !!obterToken();
};

export const requisicao = async <T>(
  caminho: string,
  opcoes: RequestInit = {}
): Promise<T> => {
  const token = obterToken();
  const headers = new Headers(opcoes.headers || {});

  if (!headers.has('Content-Type') && !(opcoes.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = caminho.startsWith('http')
    ? caminho
    : `${import.meta.env.VITE_API_URL || ''}${caminho}`;

  let resposta: Response;
  try {
    resposta = await fetch(url, {
      ...opcoes,
      headers,
    });
  } catch {
    throw new ErroApi(
      0,
      'Não foi possível conectar ao servidor. Verifique sua conexão com a internet.'
    );
  }

  if (!resposta.ok) {
    let mensagemErro =
      'Ocorreu um erro inesperado ao processar sua solicitação.';
    let errosCampos: ErroCampo[] = [];
    try {
      const corpoErro = await resposta.json();
      if (Array.isArray(corpoErro?.erros)) {
        errosCampos = corpoErro.erros;
      }
      if (typeof corpoErro?.detail === 'string') {
        mensagemErro = corpoErro.detail;
      } else if (
        Array.isArray(corpoErro?.detail) &&
        corpoErro.detail.length > 0
      ) {
        mensagemErro = corpoErro.detail[0]?.msg || mensagemErro;
      }
    } catch {
      // Se não for JSON (ex.: erro de proxy 500/502 do Vite com ECONNREFUSED)
      if (
        resposta.status === 502 ||
        resposta.status === 503 ||
        resposta.status === 504
      ) {
        mensagemErro =
          'O serviço do Vero está temporariamente indisponível. Tente novamente em instantes.';
      } else if (resposta.status === 500) {
        mensagemErro =
          'Não foi possível concluir sua ação agora. Tente novamente em alguns instantes.';
      } else if (resposta.statusText) {
        mensagemErro = resposta.statusText;
      }
    }

    if (resposta.status === 401) {
      let tokenProprio: string | null = null;
      try {
        tokenProprio =
          localStorage.getItem('vero_token_proprio') ||
          sessionStorage.getItem('vero_token_proprio');
      } catch {
        tokenProprio = null;
      }

      if (tokenProprio) {
        localStorage.removeItem('vero_token_proprio');
        localStorage.removeItem('vero_titular_ativo');
        try {
          sessionStorage.removeItem('vero_token_proprio');
          sessionStorage.removeItem('vero_titular_ativo');
        } catch {
          // Ignora storage indisponível
        }
        salvarToken(tokenProprio);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('vero:acompanhante-alterado'));
        }
      } else {
        limparSessao();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('vero:sessao-expirada'));
        }
      }
    }

    throw new ErroApi(resposta.status, mensagemErro, errosCampos);
  }

  if (resposta.status === 204) {
    return {} as T;
  }

  return (await resposta.json()) as T;
};
