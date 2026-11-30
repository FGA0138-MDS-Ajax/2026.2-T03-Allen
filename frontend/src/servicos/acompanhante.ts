/**
 * Serviço de perfil de acompanhante familiar (RF06 / #175).
 * Permite ao titular convidar, listar e revogar acompanhantes, e ao familiar
 * aceitar convites e alternar temporariamente para a conta do titular.
 */

import { extrairDigitos } from '../utils/telefone';
import { obterToken, requisicao, salvarToken } from './api';
import { RespostaToken } from './auth';

export interface AcompanhanteAutorizado {
  id: string;
  usuario: string;
  data_convite: string;
  pode_editar: boolean;
  data_aceite: string | null;
}

export interface ConviteRecebido {
  id_titular: string;
  nome_titular: string;
  status: 'pendente' | 'autorizado' | string;
  data_convite: string;
}

export interface RespostaConvite {
  status: string;
  convite_id: string;
  mensagem: string;
}

export interface RespostaAcaoAcompanhante {
  status: string;
  mensagem: string;
}

export interface TitularAtivo {
  id: string;
  nome: string;
}

const CHAVE_TOKEN_PROPRIO = 'vero_token_proprio';
const CHAVE_TITULAR_ATIVO = 'vero_titular_ativo';

export const convidarAcompanhante = async (
  telefone: string
): Promise<RespostaConvite> => {
  const digitos = extrairDigitos(telefone);
  return requisicao<RespostaConvite>('/api/v1/auth/convidar-acompanhante', {
    method: 'POST',
    body: JSON.stringify({ telefone: digitos }),
  });
};

export const listarAcompanhantes = (): Promise<AcompanhanteAutorizado[]> =>
  requisicao<AcompanhanteAutorizado[]>('/api/v1/auth/contas-com-acompanhantes');

export const revogarAcessoAcompanhante = (
  conviteId: string
): Promise<RespostaAcaoAcompanhante> =>
  requisicao<RespostaAcaoAcompanhante>(
    `/api/v1/auth/revogar-acesso/${encodeURIComponent(conviteId)}`,
    { method: 'POST' }
  );

export const listarConvitesRecebidos = (): Promise<ConviteRecebido[]> =>
  requisicao<ConviteRecebido[]>('/api/v1/auth/convites-recebidos');

export const aceitarConviteTitular = (
  idTitular: string
): Promise<RespostaAcaoAcompanhante> =>
  requisicao<RespostaAcaoAcompanhante>(
    `/api/v1/auth/aceitar-convite/${encodeURIComponent(idTitular)}`,
    { method: 'POST' }
  );

const notificarAlteracaoAcompanhante = (): void => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('vero:acompanhante-alterado'));
  }
};

export const obterTitularAtivo = (): TitularAtivo | null => {
  try {
    const bruto =
      localStorage.getItem(CHAVE_TITULAR_ATIVO) ||
      sessionStorage.getItem(CHAVE_TITULAR_ATIVO);
    if (!bruto) return null;
    const parsed = JSON.parse(bruto) as TitularAtivo;
    if (
      parsed &&
      typeof parsed.id === 'string' &&
      typeof parsed.nome === 'string'
    ) {
      return parsed;
    }
  } catch {
    // Ignora storage indisponível ou corrompido
  }
  return null;
};

export const entrarComoAcompanhante = async (
  idTitular: string,
  nomeTitular: string
): Promise<RespostaToken> => {
  const tokenAtual = obterToken();
  const resposta = await requisicao<RespostaToken>(
    `/api/v1/auth/acompanhar/${encodeURIComponent(idTitular)}`,
    { method: 'POST' }
  );

  try {
    if (tokenAtual && !localStorage.getItem(CHAVE_TOKEN_PROPRIO)) {
      localStorage.setItem(CHAVE_TOKEN_PROPRIO, tokenAtual);
    }
    localStorage.setItem(
      CHAVE_TITULAR_ATIVO,
      JSON.stringify({ id: idTitular, nome: nomeTitular })
    );
    sessionStorage.removeItem(CHAVE_TOKEN_PROPRIO);
    sessionStorage.removeItem(CHAVE_TITULAR_ATIVO);
  } catch {
    // Segue mesmo se storage não estiver disponível
  }

  salvarToken(resposta.access_token);
  notificarAlteracaoAcompanhante();
  return resposta;
};

export const voltarParaMinhaConta = (): boolean => {
  try {
    const tokenProprio =
      localStorage.getItem(CHAVE_TOKEN_PROPRIO) ||
      sessionStorage.getItem(CHAVE_TOKEN_PROPRIO);
    localStorage.removeItem(CHAVE_TOKEN_PROPRIO);
    localStorage.removeItem(CHAVE_TITULAR_ATIVO);
    sessionStorage.removeItem(CHAVE_TOKEN_PROPRIO);
    sessionStorage.removeItem(CHAVE_TITULAR_ATIVO);
    if (tokenProprio) {
      salvarToken(tokenProprio);
      notificarAlteracaoAcompanhante();
      return true;
    }
  } catch {
    // Ignora storage indisponível
  }
  notificarAlteracaoAcompanhante();
  return false;
};

export const limparEstadoAcompanhante = (): void => {
  try {
    localStorage.removeItem(CHAVE_TOKEN_PROPRIO);
    localStorage.removeItem(CHAVE_TITULAR_ATIVO);
    sessionStorage.removeItem(CHAVE_TOKEN_PROPRIO);
    sessionStorage.removeItem(CHAVE_TITULAR_ATIVO);
  } catch {
    // Ignora storage indisponível
  }
  notificarAlteracaoAcompanhante();
};
