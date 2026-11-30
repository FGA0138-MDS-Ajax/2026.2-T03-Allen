import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertaStatus,
  BarraNavegacao,
  Botao,
  BotaoAudio,
  CampoTexto,
  IconEdit,
  IconInvestimento,
} from '../../components';
import {
  ErroApi,
  Indexador,
  InvestimentoSaida,
  LIMITES_INVESTIMENTO,
  MENSAGENS_INVESTIMENTO,
  TipoInvestimento,
  cadastrarInvestimento,
  editarInvestimento,
  listarInvestimentos,
  valorParaCentavos,
} from '../../servicos';
import { parsearValorMonetario } from '../../utils/nfce';
import { reaisPorExtenso } from '../../utils/valorPorExtenso';
import styles from './Investimentos.module.css';

type CampoFormulario =
  'nome' | 'valor' | 'aplicadoEm' | 'venceEm' | 'taxa' | 'geral';

type ErrosFormulario = Partial<Record<CampoFormulario, string>>;

interface Formulario {
  tipo: TipoInvestimento;
  nome: string;
  instituicao: string;
  valorTexto: string;
  aplicadoEm: string;
  venceEm: string;
  indexador: Indexador;
  taxaTexto: string;
  liquidezDiaria: boolean;
}

/** Campo da API → campo da tela, para mostrar o erro no lugar certo. */
const CAMPO_DA_API: Record<string, CampoFormulario> = {
  nome: 'nome',
  valor_aplicado: 'valor',
  aplicado_em: 'aplicadoEm',
  vence_em: 'venceEm',
  taxa: 'taxa',
};

const NOME_DO_TIPO: Record<TipoInvestimento, string> = {
  cdb: 'CDB',
  renda_fixa: 'Renda fixa',
};

/** Hoje no aparelho, no formato AAAA-MM-DD. */
const hojeIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const formularioVazio = (): Formulario => ({
  tipo: 'cdb',
  nome: '',
  instituicao: '',
  valorTexto: '',
  aplicadoEm: hojeIso(),
  venceEm: '',
  indexador: 'cdi',
  taxaTexto: '',
  liquidezDiaria: false,
});

const formatarMoeda = (centavos: number): string =>
  (centavos / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

const formatarData = (iso: string): string => {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
};

const formatarTaxa = (taxa: string | number): string =>
  Number(taxa).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

const textoRentabilidade = (indexador: Indexador, taxa: string): string =>
  indexador === 'cdi'
    ? `Rende ${formatarTaxa(taxa)}% do CDI`
    : `Rende ${formatarTaxa(taxa)}% ao ano`;

/** Investimento da lista no formulário, para editar (#207). */
const paraFormulario = (item: InvestimentoSaida): Formulario => ({
  tipo: item.tipo,
  nome: item.nome,
  instituicao: item.instituicao ?? '',
  valorTexto: (valorParaCentavos(item.valor_aplicado) / 100).toLocaleString(
    'pt-BR',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  ),
  aplicadoEm: item.aplicado_em,
  venceEm: item.vence_em ?? '',
  indexador: item.indexador,
  taxaTexto: formatarTaxa(item.taxa),
  liquidezDiaria: item.liquidez_diaria,
});

/** "12,5" ou "12.5" → 12.5; vazio ou inválido → null. */
const lerTaxa = (texto: string): number | null => {
  const limpo = texto.replace('%', '').trim().replace(',', '.');
  if (!limpo) return null;
  const numero = Number(limpo);
  return Number.isFinite(numero) ? numero : null;
};

/** Mesmas regras e mensagens da API (RF35). */
function validar(form: Formulario): ErrosFormulario {
  const erros: ErrosFormulario = {};
  const m = MENSAGENS_INVESTIMENTO;

  if (!form.nome.trim()) erros.nome = m.nomeEmBranco;

  const centavos = parsearValorMonetario(form.valorTexto);
  if (!centavos || centavos <= 0) {
    erros.valor = m.valorInvalido;
  } else if (centavos > LIMITES_INVESTIMENTO.valorMaximoCentavos) {
    erros.valor = m.valorMuitoAlto;
  }

  if (!form.aplicadoEm) {
    erros.aplicadoEm = 'Escolha o dia em que você aplicou o dinheiro.';
  } else if (form.aplicadoEm > hojeIso()) {
    erros.aplicadoEm = m.aplicacaoNoFuturo;
  }

  if (form.venceEm && form.aplicadoEm && form.venceEm <= form.aplicadoEm) {
    erros.venceEm = m.vencimentoAntesDaAplicacao;
  }

  const taxa = lerTaxa(form.taxaTexto);
  const maximo =
    form.indexador === 'cdi'
      ? LIMITES_INVESTIMENTO.percentualCdiMaximo
      : LIMITES_INVESTIMENTO.taxaPrefixadaMaxima;
  if (taxa === null || taxa <= 0 || taxa > maximo) {
    erros.taxa =
      form.indexador === 'cdi'
        ? m.percentualCdiForaDoLimite(maximo)
        : m.taxaPrefixadaForaDoLimite(maximo);
  }

  return erros;
}

interface OpcaoEscolha<T extends string> {
  valor: T;
  titulo: string;
  explicacao: string;
}

/** Grupo de botões grandes de escolha única (mais fácil que uma lista). */
function GrupoEscolha<T extends string>({
  legenda,
  nome,
  opcoes,
  selecionado,
  aoEscolher,
}: {
  legenda: string;
  nome: string;
  opcoes: OpcaoEscolha<T>[];
  selecionado: T;
  aoEscolher: (valor: T) => void;
}) {
  return (
    <fieldset className={styles.grupoEscolha}>
      <legend className={styles.rotuloCampo}>{legenda}</legend>
      <div className={styles.opcoes}>
        {opcoes.map((opcao) => (
          <label
            key={opcao.valor}
            className={`${styles.opcao} ${
              selecionado === opcao.valor ? styles.opcaoAtiva : ''
            }`}
          >
            <input
              type="radio"
              name={nome}
              value={opcao.valor}
              checked={selecionado === opcao.valor}
              onChange={() => aoEscolher(opcao.valor)}
              className={styles.radio}
            />
            <span className={styles.opcaoTitulo}>{opcao.titulo}</span>
            <span className={styles.opcaoExplicacao}>{opcao.explicacao}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const Investimentos: React.FC = () => {
  const [investimentos, setInvestimentos] = useState<InvestimentoSaida[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState<string | null>(null);
  const [form, setForm] = useState<Formulario>(formularioVazio);
  const [erros, setErros] = useState<ErrosFormulario>({});
  const [salvando, setSalvando] = useState(false);
  const [sucesso, setSucesso] = useState<string | null>(null);
  // Investimento que está sendo editado no formulário (#207)
  const [editando, setEditando] = useState<InvestimentoSaida | null>(null);
  const listaRef = useRef<HTMLElement>(null);
  const formularioRef = useRef<HTMLElement>(null);
  const tituloFormularioRef = useRef<HTMLHeadingElement>(null);

  // Ao tocar em Editar, leva a pessoa ao formulário e anuncia o título
  useEffect(() => {
    if (!editando) return;
    formularioRef.current?.scrollIntoView?.({ behavior: 'smooth' });
    tituloFormularioRef.current?.focus({ preventScroll: true });
  }, [editando]);

  const carregar = useCallback(async () => {
    try {
      setInvestimentos(await listarInvestimentos());
      setErroLista(null);
    } catch (e) {
      setErroLista(
        e instanceof ErroApi
          ? e.detalhe
          : 'Não foi possível carregar seus investimentos agora. Tente de novo.'
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const totalCentavos = useMemo(
    () =>
      investimentos.reduce(
        (soma, item) => soma + valorParaCentavos(item.valor_aplicado),
        0
      ),
    [investimentos]
  );

  const mudar = <K extends keyof Formulario>(
    campo: K,
    valor: Formulario[K]
  ) => {
    setForm((anterior) => ({ ...anterior, [campo]: valor }));
    setErros({});
    setSucesso(null);
  };

  const comecarEdicao = (item: InvestimentoSaida) => {
    setEditando(item);
    setForm(paraFormulario(item));
    setErros({});
    setSucesso(null);
  };

  const cancelarEdicao = () => {
    setEditando(null);
    setForm(formularioVazio());
    setErros({});
  };

  const salvar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (salvando) return;
    setSucesso(null);

    const encontrados = validar(form);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setSalvando(true);
    try {
      const dados = {
        tipo: form.tipo,
        nome: form.nome,
        instituicao: form.instituicao,
        centavos: parsearValorMonetario(form.valorTexto) ?? 0,
        aplicadoEm: form.aplicadoEm,
        venceEm: form.venceEm || undefined,
        indexador: form.indexador,
        taxa: lerTaxa(form.taxaTexto) ?? 0,
        liquidezDiaria: form.liquidezDiaria,
      };
      const salvo = editando
        ? await editarInvestimento(editando.id, dados)
        : await cadastrarInvestimento(dados);
      setSucesso(
        editando
          ? `Investimento "${salvo.nome}" alterado no Vero.`
          : `Investimento "${salvo.nome}" guardado no Vero.`
      );
      setForm(formularioVazio());
      setErros({});
      // Lista e total atualizados na hora
      await carregar();
      if (editando) {
        setEditando(null);
        listaRef.current?.scrollIntoView?.({ behavior: 'smooth' });
      }
    } catch (e) {
      if (e instanceof ErroApi && e.erros.length > 0) {
        // Mostra cada motivo da API no campo certo
        const daApi: ErrosFormulario = {};
        for (const { campo, mensagem } of e.erros) {
          const campoTela = CAMPO_DA_API[campo] ?? 'geral';
          daApi[campoTela] ??= mensagem;
        }
        setErros(daApi);
      } else {
        setErros({
          geral:
            e instanceof ErroApi
              ? e.detalhe
              : 'Não foi possível guardar agora. Tente de novo em instantes.',
        });
      }
    } finally {
      setSalvando(false);
    }
  };

  const textoResumoAudio =
    investimentos.length === 0
      ? 'Você ainda não anotou nenhum investimento no Vero.'
      : `Você tem ${investimentos.length} ${
          investimentos.length === 1 ? 'investimento' : 'investimentos'
        }, com ${reaisPorExtenso(totalCentavos)} aplicados no total.`;

  const ehCdi = form.indexador === 'cdi';

  return (
    <div className={styles.pageWrapper}>
      <BarraNavegacao rotaAtiva="/investimentos" />

      <main className={styles.pageContainer}>
        <div className={styles.cabecalho}>
          <div>
            <h1 className={styles.tituloPrincipal}>Investimentos</h1>
            <p className={styles.subtituloPrincipal}>
              Anote o dinheiro que você aplicou em CDB ou em outra renda fixa e
              acompanhe tudo em um só lugar.
            </p>
          </div>
          <BotaoAudio
            textoParaLer={textoResumoAudio}
            rotuloAcessivel="Ouvir resumo dos investimentos"
          />
        </div>

        {sucesso && <AlertaStatus tipo="sucesso">{sucesso}</AlertaStatus>}

        {/* Lista dos investimentos */}
        <section
          ref={listaRef}
          className={styles.card}
          aria-labelledby="titulo-lista"
        >
          <h2 id="titulo-lista" className={styles.tituloCard}>
            Seus investimentos
          </h2>

          {erroLista && <AlertaStatus tipo="erro">{erroLista}</AlertaStatus>}

          {carregando ? (
            <p className={styles.estadoVazio}>Carregando seus investimentos…</p>
          ) : investimentos.length === 0 ? (
            !erroLista && (
              <p className={styles.estadoVazio}>
                Você ainda não anotou nenhum investimento. Use o formulário
                abaixo para anotar o primeiro.
              </p>
            )
          ) : (
            <>
              <div className={styles.total}>
                <span className={styles.totalRotulo}>Total aplicado</span>
                <span className={styles.totalValor}>
                  {formatarMoeda(totalCentavos)}
                </span>
              </div>

              <ul className={styles.lista}>
                {investimentos.map((item) => (
                  <li
                    key={item.id}
                    className={`${styles.item} ${
                      editando?.id === item.id ? styles.itemEditando : ''
                    }`}
                  >
                    <div className={styles.itemTopo}>
                      <span className={styles.icone} aria-hidden="true">
                        <IconInvestimento size={22} />
                      </span>
                      <div className={styles.itemTitulos}>
                        <strong className={styles.itemNome}>{item.nome}</strong>
                        <span className={styles.itemDetalhe}>
                          <span className={styles.badgeTipo}>
                            {NOME_DO_TIPO[item.tipo]}
                          </span>
                          {item.instituicao && <span>{item.instituicao}</span>}
                        </span>
                      </div>
                      <strong className={styles.itemValor}>
                        {formatarMoeda(valorParaCentavos(item.valor_aplicado))}
                      </strong>
                    </div>
                    <ul className={styles.itemFatos}>
                      <li>{textoRentabilidade(item.indexador, item.taxa)}</li>
                      <li>Aplicado em {formatarData(item.aplicado_em)}</li>
                      <li>
                        {item.vence_em
                          ? `O dinheiro volta em ${formatarData(item.vence_em)}`
                          : 'Sem data para acabar'}
                      </li>
                      {item.liquidez_diaria && (
                        <li>Pode tirar o dinheiro a qualquer dia</li>
                      )}
                    </ul>
                    {/* O nome acessível começa pelo texto visível (WCAG 2.5.3) */}
                    <button
                      type="button"
                      className={styles.btnEditar}
                      onClick={() => comecarEdicao(item)}
                      aria-label={`Editar: ${item.nome}`}
                    >
                      <IconEdit size={20} aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Cadastro (RF35) */}
        <section
          ref={formularioRef}
          className={styles.card}
          aria-labelledby="titulo-anotar"
        >
          <h2
            id="titulo-anotar"
            ref={tituloFormularioRef}
            tabIndex={-1}
            className={styles.tituloCard}
          >
            {editando ? 'Editar investimento' : 'Anotar um investimento'}
          </h2>
          <p className={styles.descricaoCard}>
            {editando
              ? `Você está corrigindo "${editando.nome}". Mude o que precisar e toque em Salvar alteração.`
              : 'Os dados estão no comprovante ou no aplicativo do seu banco.'}
          </p>

          <form className={styles.formulario} onSubmit={salvar} noValidate>
            {erros.geral && (
              <AlertaStatus tipo="erro">{erros.geral}</AlertaStatus>
            )}

            <GrupoEscolha<TipoInvestimento>
              legenda="Tipo de investimento"
              nome="tipo"
              selecionado={form.tipo}
              aoEscolher={(valor) => mudar('tipo', valor)}
              opcoes={[
                {
                  valor: 'cdb',
                  titulo: 'CDB',
                  explicacao: 'Certificado de Depósito Bancário',
                },
                {
                  valor: 'renda_fixa',
                  titulo: 'Outra renda fixa',
                  explicacao: 'LCI, LCA, Tesouro Direto, poupança…',
                },
              ]}
            />

            <CampoTexto
              rotulo="Nome do investimento"
              placeholder="Ex.: CDB do Inter"
              value={form.nome}
              onChange={(e) => mudar('nome', e.target.value)}
              erro={erros.nome}
              maxLength={255}
            />

            <CampoTexto
              rotulo="Banco ou corretora (opcional)"
              placeholder="Ex.: Caixa"
              value={form.instituicao}
              onChange={(e) => mudar('instituicao', e.target.value)}
              maxLength={255}
            />

            <CampoTexto
              rotulo="Valor aplicado (R$)"
              placeholder="Exemplo: 1.500,00"
              inputMode="decimal"
              value={form.valorTexto}
              onChange={(e) => mudar('valorTexto', e.target.value)}
              erro={erros.valor}
            />

            <CampoTexto
              rotulo="Dia em que você aplicou"
              type="date"
              max={hojeIso()}
              value={form.aplicadoEm}
              onChange={(e) => mudar('aplicadoEm', e.target.value)}
              erro={erros.aplicadoEm}
            />

            <CampoTexto
              rotulo="Dia em que o dinheiro volta (vencimento)"
              ajuda="Deixe em branco se o investimento não tem data para acabar."
              type="date"
              min={form.aplicadoEm || undefined}
              value={form.venceEm}
              onChange={(e) => mudar('venceEm', e.target.value)}
              erro={erros.venceEm}
            />

            <GrupoEscolha<Indexador>
              legenda="Como ele rende"
              nome="indexador"
              selecionado={form.indexador}
              aoEscolher={(valor) => mudar('indexador', valor)}
              opcoes={[
                {
                  valor: 'cdi',
                  titulo: 'Porcentagem do CDI',
                  explicacao: 'Exemplo: 110% do CDI',
                },
                {
                  valor: 'prefixado',
                  titulo: 'Taxa por ano',
                  explicacao: 'Exemplo: 12% ao ano',
                },
              ]}
            />

            <CampoTexto
              rotulo={
                ehCdi ? 'Porcentagem do CDI (%)' : 'Quanto rende por ano (%)'
              }
              placeholder={ehCdi ? 'Exemplo: 110' : 'Exemplo: 12,5'}
              inputMode="decimal"
              value={form.taxaTexto}
              onChange={(e) => mudar('taxaTexto', e.target.value)}
              erro={erros.taxa}
            />

            <label className={styles.caixaMarcar}>
              <input
                type="checkbox"
                checked={form.liquidezDiaria}
                onChange={(e) => mudar('liquidezDiaria', e.target.checked)}
              />
              <span>
                Posso tirar o dinheiro a qualquer dia, sem esperar o vencimento
              </span>
            </label>

            <div className={styles.acoesFormulario}>
              <Botao
                type="submit"
                variant="primary"
                fullWidth
                carregando={salvando}
                textoCarregando={editando ? 'Salvando…' : 'Guardando…'}
              >
                {editando ? 'Salvar alteração' : 'Guardar investimento'}
              </Botao>
              {editando && (
                <Botao
                  type="button"
                  variant="secondary"
                  fullWidth
                  disabled={salvando}
                  onClick={cancelarEdicao}
                >
                  Cancelar
                </Botao>
              )}
            </div>
          </form>
        </section>
      </main>
    </div>
  );
};
