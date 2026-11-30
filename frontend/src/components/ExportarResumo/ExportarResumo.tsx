import React, { useId, useMemo, useState } from 'react';
import { AlertaStatus } from '../AlertaStatus/AlertaStatus';
import { Botao } from '../Botao/Botao';
import { ErroApi } from '../../servicos/api';
import { baixarResumo, FormatoResumo } from '../../servicos/resumo';
import { mesesParaEscolher } from '../../utils/meses';
import styles from './ExportarResumo.module.css';

const NOME_DO_FORMATO: Record<FormatoResumo, string> = {
  pdf: 'PDF',
  csv: 'planilha (CSV)',
};

/** Botões para baixar o resumo do mês em PDF ou CSV (RF38). */
export const ExportarResumo: React.FC = () => {
  const idSeletor = useId();
  const meses = useMemo(() => mesesParaEscolher(), []);
  const [mes, setMes] = useState(meses[0].valor);
  const [baixando, setBaixando] = useState<FormatoResumo | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const baixar = async (formato: FormatoResumo) => {
    if (baixando) return;
    setBaixando(formato);
    setSucesso(null);
    setErro(null);
    try {
      const nome = await baixarResumo(mes, formato);
      setSucesso(
        `Pronto! O arquivo "${nome}" foi salvo nos downloads do aparelho.`
      );
    } catch (e) {
      setErro(
        e instanceof ErroApi
          ? e.detalhe
          : 'Não foi possível baixar o resumo agora. Tente de novo em instantes.'
      );
    } finally {
      setBaixando(null);
    }
  };

  return (
    <section className={styles.card} aria-labelledby={`${idSeletor}-titulo`}>
      <h2 id={`${idSeletor}-titulo`} className={styles.titulo}>
        Baixar resumo do mês
      </h2>
      <p className={styles.descricao}>
        Guarde ou envie para alguém de confiança o resumo com o que entrou, o
        que saiu e as contas do mês.
      </p>

      <label htmlFor={idSeletor} className={styles.rotulo}>
        Mês do resumo
      </label>
      <select
        id={idSeletor}
        className={styles.seletor}
        value={mes}
        onChange={(e) => {
          setMes(e.target.value);
          setSucesso(null);
          setErro(null);
        }}
        disabled={baixando !== null}
      >
        {meses.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.nome}
          </option>
        ))}
      </select>

      <div className={styles.botoes}>
        {(['pdf', 'csv'] as FormatoResumo[]).map((formato) => (
          <Botao
            key={formato}
            type="button"
            variant={formato === 'pdf' ? 'primary' : 'secondary'}
            fullWidth
            carregando={baixando === formato}
            textoCarregando="Preparando o arquivo…"
            disabled={baixando !== null && baixando !== formato}
            onClick={() => baixar(formato)}
          >
            {`Baixar em ${NOME_DO_FORMATO[formato]}`}
          </Botao>
        ))}
      </div>

      <div aria-live="polite">
        {sucesso && <AlertaStatus tipo="sucesso">{sucesso}</AlertaStatus>}
        {erro && <AlertaStatus tipo="erro">{erro}</AlertaStatus>}
      </div>
    </section>
  );
};
