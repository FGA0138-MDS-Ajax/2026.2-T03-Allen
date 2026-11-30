export type ModoPeriodo = 'todos' | 'mes' | 'datas';

export interface FiltroPeriodo {
  modo: ModoPeriodo;
  mes: string; // AAAA-MM
  dataInicio: string; // AAAA-MM-DD ou ''
  dataFim: string; // AAAA-MM-DD ou ''
}

export function deslocarMes(mesIso: string, delta: number): string {
  const [anoStr, mesStr] = mesIso.split('-');
  const ano = Number(anoStr);
  const mes = Number(mesStr) - 1;
  const nova = new Date(ano, mes + delta, 1);
  return `${nova.getFullYear()}-${String(nova.getMonth() + 1).padStart(2, '0')}`;
}

export function formatarNomeMes(mesIso: string): string {
  if (!/^\d{4}-\d{2}$/.test(mesIso)) return mesIso;
  const [anoStr, mesStr] = mesIso.split('-');
  const data = new Date(Number(anoStr), Number(mesStr) - 1, 1, 12);
  const texto = data.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function intervaloInvalido(periodo: FiltroPeriodo): boolean {
  return (
    periodo.modo === 'datas' &&
    Boolean(periodo.dataInicio) &&
    Boolean(periodo.dataFim) &&
    periodo.dataInicio > periodo.dataFim
  );
}

export function dataNoPeriodo(
  dataIso: string,
  periodo: FiltroPeriodo
): boolean {
  if (periodo.modo === 'todos') return true;
  if (periodo.modo === 'mes') return dataIso.startsWith(periodo.mes);
  if (intervaloInvalido(periodo)) return false;
  if (periodo.dataInicio && dataIso < periodo.dataInicio) return false;
  if (periodo.dataFim && dataIso > periodo.dataFim) return false;
  return true;
}
