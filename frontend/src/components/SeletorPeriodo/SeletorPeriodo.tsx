import React from 'react';
import styles from './SeletorPeriodo.module.css';
import {
  FiltroPeriodo,
  deslocarMes,
  formatarNomeMes,
  intervaloInvalido,
} from './periodo';

export interface SeletorPeriodoProps {
  valor: FiltroPeriodo;
  aoAlterar: (novo: FiltroPeriodo) => void;
  mesAtual: string; // AAAA-MM
  permitirTodos?: boolean;
  rotuloRegiao?: string;
}

export const SeletorPeriodo: React.FC<SeletorPeriodoProps> = ({
  valor,
  aoAlterar,
  mesAtual,
  permitirTodos = false,
  rotuloRegiao = 'Filtrar por período',
}) => {
  const nomeMes = formatarNomeMes(valor.mes);
  const erroIntervalo = intervaloInvalido(valor);
  const idPrefixo = React.useId();

  return (
    <section className={styles.container} aria-label={rotuloRegiao}>
      <div className={styles.linhaTopo}>
        <div
          className={styles.modos}
          role="group"
          aria-label="Tipo de filtro de período"
        >
          {permitirTodos && (
            <button
              type="button"
              aria-pressed={valor.modo === 'todos'}
              className={`${styles.btnModo} ${valor.modo === 'todos' ? styles.btnModoAtivo : ''}`}
              onClick={() => aoAlterar({ ...valor, modo: 'todos' })}
            >
              Todos os meses
            </button>
          )}
          <button
            type="button"
            aria-pressed={valor.modo === 'mes'}
            className={`${styles.btnModo} ${valor.modo === 'mes' ? styles.btnModoAtivo : ''}`}
            onClick={() => aoAlterar({ ...valor, modo: 'mes' })}
          >
            Por mês
          </button>
          <button
            type="button"
            aria-pressed={valor.modo === 'datas'}
            className={`${styles.btnModo} ${valor.modo === 'datas' ? styles.btnModoAtivo : ''}`}
            onClick={() => aoAlterar({ ...valor, modo: 'datas' })}
          >
            Por datas
          </button>
        </div>

        {valor.modo === 'mes' && valor.mes !== mesAtual && (
          <button
            type="button"
            className={styles.btnSecundario}
            onClick={() => aoAlterar({ ...valor, mes: mesAtual })}
          >
            Voltar para este mês
          </button>
        )}

        {valor.modo === 'datas' && (valor.dataInicio || valor.dataFim) && (
          <button
            type="button"
            className={styles.btnSecundario}
            onClick={() => aoAlterar({ ...valor, dataInicio: '', dataFim: '' })}
          >
            Limpar datas
          </button>
        )}
      </div>

      {valor.modo === 'mes' && (
        <div className={styles.navegadorMes}>
          <button
            type="button"
            className={styles.btnNavegar}
            onClick={() =>
              aoAlterar({ ...valor, mes: deslocarMes(valor.mes, -1) })
            }
          >
            <span aria-hidden="true">‹</span>
            <span>Mês anterior</span>
          </button>

          <strong className={styles.mesAtualTexto} aria-live="polite">
            {nomeMes}
          </strong>

          <button
            type="button"
            className={styles.btnNavegar}
            onClick={() =>
              aoAlterar({ ...valor, mes: deslocarMes(valor.mes, 1) })
            }
          >
            <span>Próximo mês</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      )}

      {valor.modo === 'datas' && (
        <>
          <div className={styles.gradeDatas}>
            <div className={styles.campoGrupo}>
              <label
                htmlFor={`${idPrefixo}-inicio`}
                className={styles.rotuloData}
              >
                Data inicial
              </label>
              <input
                id={`${idPrefixo}-inicio`}
                type="date"
                className={styles.inputData}
                value={valor.dataInicio}
                onChange={(e) =>
                  aoAlterar({ ...valor, dataInicio: e.target.value })
                }
              />
            </div>

            <div className={styles.campoGrupo}>
              <label htmlFor={`${idPrefixo}-fim`} className={styles.rotuloData}>
                Data final
              </label>
              <input
                id={`${idPrefixo}-fim`}
                type="date"
                className={styles.inputData}
                value={valor.dataFim}
                onChange={(e) =>
                  aoAlterar({ ...valor, dataFim: e.target.value })
                }
              />
            </div>
          </div>

          {erroIntervalo && (
            <p role="alert" className={styles.erroDatas}>
              A data inicial não pode ser depois da data final.
            </p>
          )}
        </>
      )}
    </section>
  );
};
