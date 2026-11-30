/**
 * Investimentos da pessoa (RF35): CDB e outras aplicações de renda fixa.
 *
 * Rotas da API: POST e GET /api/v1/investimentos.
 */

import { requisicao } from './api';
import { centavosParaValor } from './transacoes';

export type TipoInvestimento = 'cdb' | 'renda_fixa';

/** Como a rentabilidade foi contratada: % ao ano ou % do CDI. */
export type Indexador = 'prefixado' | 'cdi';

export interface InvestimentoSaida {
  id: string;
  tipo: TipoInvestimento;
  nome: string;
  instituicao: string | null;
  /** Texto decimal em reais (ex.: "1500.00"). */
  valor_aplicado: string;
  aplicado_em: string; // AAAA-MM-DD
  vence_em: string | null;
  indexador: Indexador;
  /** Texto decimal: % ao ano (prefixado) ou % do CDI (cdi). */
  taxa: string;
  liquidez_diaria: boolean;
  criado_em: string;
}

export interface NovoInvestimento {
  tipo: TipoInvestimento;
  nome: string;
  instituicao?: string;
  centavos: number;
  aplicadoEm: string;
  venceEm?: string;
  indexador: Indexador;
  /** Taxa em número (ex.: 12.5 para 12,5%). */
  taxa: number;
  liquidezDiaria: boolean;
}

/** Mesmos limites da API (Limites em backend/app/modulos/investimentos). */
export const LIMITES_INVESTIMENTO = {
  valorMaximoCentavos: 999_999_999_999,
  taxaPrefixadaMaxima: 100,
  percentualCdiMaximo: 300,
} as const;

/** Mesmos textos da API (mensagens.py do módulo de investimentos). */
export const MENSAGENS_INVESTIMENTO = {
  nomeEmBranco:
    'Falta o nome do investimento. Exemplo: CDB do Banco do Brasil.',
  valorInvalido:
    'O valor aplicado precisa ser maior que zero. Confira e tente de novo.',
  valorMuitoAlto: 'O valor aplicado está muito alto. Confira e tente de novo.',
  aplicacaoNoFuturo:
    'O dia em que você aplicou ainda não chegou. Use hoje ou um dia antes.',
  vencimentoAntesDaAplicacao:
    'O dia em que o dinheiro volta precisa ser depois do dia em que você aplicou.',
  taxaPrefixadaForaDoLimite: (maximo: number) =>
    `Quanto rende por ano precisa ser mais que 0% e até ${maximo}%. Confira e tente de novo.`,
  percentualCdiForaDoLimite: (maximo: number) =>
    `A porcentagem do CDI precisa ser mais que 0% e até ${maximo}%. Confira e tente de novo.`,
} as const;

export const listarInvestimentos = (): Promise<InvestimentoSaida[]> =>
  requisicao<InvestimentoSaida[]>('/api/v1/investimentos');

/** Investimento da tela no formato da API (cadastro e edição). */
const corpoDoInvestimento = (novo: NovoInvestimento): string =>
  JSON.stringify({
    tipo: novo.tipo,
    nome: novo.nome.trim(),
    instituicao: novo.instituicao?.trim() || null,
    valor_aplicado: centavosParaValor(novo.centavos),
    aplicado_em: novo.aplicadoEm,
    vence_em: novo.venceEm || null,
    indexador: novo.indexador,
    taxa: novo.taxa.toFixed(2),
    liquidez_diaria: novo.liquidezDiaria,
  });

export const cadastrarInvestimento = (
  novo: NovoInvestimento
): Promise<InvestimentoSaida> =>
  requisicao<InvestimentoSaida>('/api/v1/investimentos', {
    method: 'POST',
    body: corpoDoInvestimento(novo),
  });

/**
 * Corrige um investimento (#207). Manda todos os campos: banco e vencimento vazios
 * são apagados, e a API confere tudo com as mesmas regras do cadastro.
 */
export const editarInvestimento = (
  id: string,
  dados: NovoInvestimento
): Promise<InvestimentoSaida> =>
  requisicao<InvestimentoSaida>(`/api/v1/investimentos/${id}`, {
    method: 'PATCH',
    body: corpoDoInvestimento(dados),
  });
