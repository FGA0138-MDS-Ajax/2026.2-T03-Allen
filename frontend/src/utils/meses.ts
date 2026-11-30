/** Meses para escolher o resumo a baixar (RF38). */

/** Quantos meses aparecem para escolher, contando o atual. */
const MESES_PARA_ESCOLHER = 12;

export interface OpcaoMes {
  valor: string; // AAAA-MM
  nome: string; // "novembro de 2026"
}

/** O mês atual e os anteriores, do mais recente para o mais antigo. */
export function mesesParaEscolher(
  hoje: Date = new Date(),
  quantidade: number = MESES_PARA_ESCOLHER
): OpcaoMes[] {
  return Array.from({ length: quantidade }, (_, i) => {
    const data = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    return {
      valor: `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`,
      nome: data.toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric',
      }),
    };
  });
}
