import React, { useCallback, useEffect, useState, useMemo } from 'react';
import styles from './Inicio.module.css';
import {
  BarraNavegacao,
  BotaoAudio,
  GraficoSaldo,
  IconPlus,
  IconWhatsApp,
  IconBills,
  IconMarket,
  IconPharmacy,
  IconTransport,
  IconHome,
  IconOther,
  IconClock,
  IconAlert,
  IconTrash,
  AlertaStatus,
} from '../../components';
import { useNavegacao } from '../../router';
import { useTempoReal } from '../../hooks/useTempoReal';
import { parsearValorMonetario } from '../../utils/nfce';
import { reaisPorExtenso } from '../../utils/valorPorExtenso';
import { diaDaContaNoSaldo, paraIso } from '../../utils/vencimento';
import { listarContas, ContaSaida } from '../../servicos';
import {
  useDadosDoMes,
  saldoPorDia,
  fracaoDisponivel,
  nivelDisponivel,
  mensagemDisponivel,
  Lancamento,
} from '../../servicos/dadosDoMes';

export const Inicio: React.FC = () => {
  const { navegar } = useNavegacao();
  const {
    hoje,
    estado,
    resumo,
    erro: erroDados,
    recarregar,
    definirMeta,
    removerLancamento,
  } = useDadosDoMes();
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);
  // Confirmação visual depois de apagar um gasto (RF20 / #100)
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  const [contas, setContas] = useState<ContaSaida[]>([]);
  const [carregandoContas, setCarregandoContas] = useState(true);
  const [erroContas, setErroContas] = useState(false);
  const [metaDigitada, setMetaDigitada] = useState<string>('');
  const [avisoMeta, setAvisoMeta] = useState<string>(
    'Quanto você deseja guardar no fim do mês.'
  );
  const [gastoParaExcluir, setGastoParaExcluir] = useState<Lancamento | null>(
    null
  );

  const carregarContas = useCallback(async () => {
    try {
      const resultado = await listarContas();
      setContas(resultado);
      setErroContas(false);
    } catch {
      setErroContas(true);
    } finally {
      setCarregandoContas(false);
    }
  }, []);

  useEffect(() => {
    void carregarContas();
  }, [carregarContas]);

  const aoReceberEventoTempoReal = useCallback(() => {
    void recarregar();
    void carregarContas();
  }, [recarregar, carregarContas]);

  // Atualiza saldo e contas após alteração pelo assistente (RF17 / #197)
  useTempoReal(aoReceberEventoTempoReal);

  // Contas ordenadas pelas mais próximas de vencer
  const contasMaisProximas = useMemo(() => {
    return contas
      .filter((c) => c.status !== 'paga')
      .sort((a, b) => a.vencimento_em.localeCompare(b.vencimento_em))
      .slice(0, 3);
  }, [contas]);

  // Saldo calculado pela API (RF19): entradas − gastos − contas do mês. A conta paga
  // antes de vencer conta no mês do pagamento (#187), e o saldo pode ficar negativo.
  const entradasFixas = resumo.entradas;
  const totalContasDoMesCentavos = resumo.contas;
  const gastosAnotados = resumo.gastos;
  const saldoDisponivelCentavos = resumo.saldo;

  // Mês sem nenhuma entrada, gasto ou conta (ex.: conta recém-criada): não há o
  // que comparar, e "você já gastou 100%" assustava quem não gastou nada (#140)
  const mesSemMovimento =
    entradasFixas === 0 &&
    gastosAnotados === 0 &&
    totalContasDoMesCentavos === 0;
  const fracao = mesSemMovimento
    ? 1
    : fracaoDisponivel(saldoDisponivelCentavos, entradasFixas);
  const percentualGasto = Math.min(
    100,
    Math.max(0, Math.round((1 - fracao) * 100))
  );
  const nivel = nivelDisponivel(fracao);
  const hojeIso = paraIso(new Date());
  const amanhaIso = paraIso(new Date(Date.now() + 24 * 60 * 60 * 1000));

  // Pontos do gráfico de saldo dia a dia, incluindo contas a pagar do mês (#189)
  const pontos = useMemo(() => {
    const contasDoMes = contas
      .map((c) => ({ conta: c, data: diaDaContaNoSaldo(c) }))
      .filter(({ data }) => data.startsWith(hoje.mes))
      .map(({ conta, data }) => ({
        dia: Number(data.slice(8, 10)),
        centavos: Math.round(Number(conta.valor) * 100),
      }));
    return saldoPorDia(estado.itens, hoje.dia, {
      contasDoMes,
      totalContasMesCentavos: totalContasDoMesCentavos,
    });
  }, [estado.itens, hoje.dia, hoje.mes, contas, totalContasDoMesCentavos]);

  // Últimos valores anotados pelo usuário (mais recentes primeiro)
  const ultimosGastos = useMemo(() => {
    // A API já devolve do mais recente para o mais antigo
    return estado.itens.slice(0, 4);
  }, [estado.itens]);

  const formatarMoeda = (centavos: number) => {
    const valor = Number.isFinite(centavos) ? centavos : 0;
    return (valor / 100).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  };

  const obterIcone = (categoria: string) => {
    const c = categoria.toLowerCase();
    if (
      c.includes('mercado') ||
      c.includes('supermercado') ||
      c.includes('feira')
    ) {
      return <IconMarket size={22} />;
    }
    if (c.includes('farm') || c.includes('remed') || c.includes('saude')) {
      return <IconPharmacy size={22} />;
    }
    if (c.includes('casa') || c.includes('aluguel') || c.includes('condom')) {
      return <IconHome size={22} />;
    }
    if (
      c.includes('transporte') ||
      c.includes('onibus') ||
      c.includes('uber') ||
      c.includes('combust')
    ) {
      return <IconTransport size={22} />;
    }
    if (
      c.includes('conta') ||
      c.includes('luz') ||
      c.includes('agua') ||
      c.includes('internet')
    ) {
      return <IconBills size={22} />;
    }
    return <IconOther size={22} />;
  };

  const salvarMeta = (e: React.FormEvent) => {
    e.preventDefault();
    const textoLimpo = metaDigitada.trim();
    if (!textoLimpo) {
      setAvisoMeta('Digite um valor numérico para a meta, por exemplo 2000.');
      return;
    }

    const centavos = parsearValorMonetario(textoLimpo);
    if (!centavos) {
      setAvisoMeta(
        'Digite um valor numérico maior que zero para a meta, por exemplo 2000 ou 2000,50.'
      );
      return;
    }

    definirMeta(centavos);
    setMetaDigitada('');
    setAvisoMeta(`Meta de saldo salva: ${formatarMoeda(centavos)}.`);
  };

  const mensagemStatusSaldo = mesSemMovimento
    ? 'Você ainda não anotou nenhuma entrada ou gasto neste mês.'
    : mensagemDisponivel(fracao);

  // Por extenso: a voz lê "mil duzentos e cinquenta reais", não "R$ 1.250,00" (RF21 / #195)
  const textoAudio = `Você ainda tem disponível no mês: ${reaisPorExtenso(
    saldoDisponivelCentavos
  )}. ${mensagemStatusSaldo}`;

  return (
    <div className={styles.pageContainer}>
      <BarraNavegacao rotaAtiva="/inicio" />

      <main className={styles.conteudo}>
        <div className={styles.gradePrincipal}>
          {/* Coluna da Esquerda: Saldo Disponível, Origem e Ações */}
          <div className={styles.coluna}>
            {erroDados && <AlertaStatus tipo="erro">{erroDados}</AlertaStatus>}
            {mensagemSucesso && (
              <AlertaStatus tipo="sucesso">{mensagemSucesso}</AlertaStatus>
            )}

            {/* Card Principal: Saldo Disponível com Origem Clara */}
            <section className={styles.card} aria-labelledby="titulo-saldo">
              <div className={styles.topoSaldo}>
                <h1 id="titulo-saldo" className={styles.rotuloSaldo}>
                  Você ainda tem disponível no mês:
                </h1>
                <BotaoAudio
                  textoParaLer={textoAudio}
                  rotuloAcessivel="Ouvir saldo"
                />
              </div>

              <div
                className={styles.valorSaldo}
                data-testid="saldo-disponivel"
                aria-label={`Saldo disponível no mês: ${formatarMoeda(saldoDisponivelCentavos)}`}
              >
                {formatarMoeda(saldoDisponivelCentavos)}
              </div>

              <div
                className={styles.barraProgresso}
                role="progressbar"
                aria-valuenow={percentualGasto}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Você já gastou ${percentualGasto}% do dinheiro do mês`}
                aria-valuetext={`Você já gastou ${percentualGasto}% do dinheiro do mês`}
              >
                <div
                  className={`${styles.barraPreenchimento} ${
                    nivel === 'bom'
                      ? styles.barraVerde
                      : nivel === 'atencao'
                        ? styles.barraAmarela
                        : styles.barraVermelha
                  }`}
                  style={{ width: `${percentualGasto}%` }}
                />
              </div>

              <p className={styles.textoStatusSaldo}>{mensagemStatusSaldo}</p>

              {/* Detalhamento didático: De onde sai esse saldo */}
              <div className={styles.origemSaldoBox}>
                <div className={styles.origemTitulo}>
                  De onde sai esse saldo:
                </div>
                <div className={styles.origemLinha}>
                  <span>Salário e entradas do mês</span>
                  <strong className={styles.valorPositivo}>
                    + {formatarMoeda(entradasFixas)}
                  </strong>
                </div>
                <div className={styles.origemLinha}>
                  <span>Contas do mês (pagas ou não)</span>
                  <strong className={styles.valorNegativo}>
                    − {formatarMoeda(totalContasDoMesCentavos)}
                  </strong>
                </div>
                <div className={styles.origemLinha}>
                  <span>Gastos anotados no dia a dia</span>
                  <strong className={styles.valorNegativo}>
                    − {formatarMoeda(gastosAnotados)}
                  </strong>
                </div>
                <div className={`${styles.origemLinha} ${styles.origemSoma}`}>
                  <span>Dinheiro livre que ainda sobra</span>
                  <span>= {formatarMoeda(saldoDisponivelCentavos)}</span>
                </div>
              </div>
            </section>

            {/* Ações Rápidas */}
            <div className={styles.acoesPrincipais}>
              <button
                type="button"
                className={styles.btnAcaoPrimaria}
                onClick={() => navegar('/anotar-gasto')}
              >
                <IconPlus size={24} />
                <span>Anotar gasto/recebimento</span>
              </button>

              <a
                href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMERO || '5561992066340'}?text=${encodeURIComponent(
                  'Olá! Gostaria de anotar um gasto no Vero.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btnWhatsApp}
              >
                <IconWhatsApp size={22} />
                <span>Anotar gasto pelo WhatsApp</span>
              </a>
            </div>

            {/* Contas Mais Próximas de Vencer (RF25, RF30) */}
            <section
              className={styles.card}
              aria-labelledby="titulo-contas-urgentes"
            >
              <div className={styles.tituloCard}>
                <h2
                  id="titulo-contas-urgentes"
                  style={{ fontSize: 20, margin: 0 }}
                >
                  Contas mais próximas de vencer
                </h2>
                <button
                  type="button"
                  className={styles.linkVerTodas}
                  onClick={() => navegar('/contas')}
                >
                  Ver todas ({contas.length})
                </button>
              </div>

              {carregandoContas ? (
                <p style={{ color: 'var(--ardosia)', fontSize: 15 }}>
                  Carregando contas cadastradas...
                </p>
              ) : erroContas ? (
                <p style={{ color: 'var(--ardosia)', fontSize: 15 }}>
                  Não foi possível carregar suas contas agora. Tente atualizar a
                  página.
                </p>
              ) : contasMaisProximas.length === 0 ? (
                <p style={{ color: 'var(--ardosia)', fontSize: 15 }}>
                  Parabéns! Nenhuma conta pendente para este mês.
                </p>
              ) : (
                <div className={styles.listaContasProximas}>
                  {contasMaisProximas.map((conta) => {
                    const dataObj = new Date(conta.vencimento_em + 'T12:00:00');
                    const dataFormatada = dataObj.toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                    });
                    const valorNum = Number(conta.valor);

                    return (
                      <div key={conta.id} className={styles.itemContaProxima}>
                        <div className={styles.infoContaProxima}>
                          <div className={styles.iconeConta} aria-hidden="true">
                            {obterIcone(conta.descricao || 'contas')}
                          </div>
                          <div className={styles.textoContaProxima}>
                            <strong className={styles.nomeContaProxima}>
                              {conta.descricao || 'Conta a pagar'}
                            </strong>
                            <span
                              className={`${styles.badgeUrgencia} ${
                                conta.status === 'em_atraso'
                                  ? styles.badgeAtraso
                                  : conta.vencimento_em === hojeIso
                                    ? styles.badgeHoje
                                    : styles.badgeAVencer
                              }`}
                            >
                              {conta.status === 'em_atraso' ? (
                                <>
                                  <IconAlert
                                    size={12}
                                    style={{
                                      display: 'inline',
                                      marginRight: 4,
                                    }}
                                  />
                                  Em atraso ({dataFormatada})
                                </>
                              ) : (
                                <>
                                  <IconClock
                                    size={12}
                                    style={{
                                      display: 'inline',
                                      marginRight: 4,
                                    }}
                                  />
                                  {/* RF28 no app: o dia por escrito, não só a data (#139) */}
                                  {conta.vencimento_em === hojeIso
                                    ? 'Vence hoje! Lembre de pagar'
                                    : conta.vencimento_em === amanhaIso
                                      ? 'Vence amanhã'
                                      : `Vence em ${dataFormatada}`}
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                        <strong className={styles.valorContaProxima}>
                          {formatarMoeda(Math.round(valorNum * 100))}
                        </strong>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Coluna da Direita: Dashboard da Sabrina (Meta de Saldo, Gráfico e Últimos Gastos) */}
          <div className={styles.coluna}>
            {/* Meta de Saldo do Mês */}
            <section className={styles.card} aria-labelledby="titulo-meta">
              <h2
                id="titulo-meta"
                className={styles.tituloCard}
                style={{ marginBottom: 8 }}
              >
                Meta de saldo do mês
              </h2>
              <form onSubmit={salvarMeta} className={styles.formMeta}>
                <label
                  htmlFor="input-meta-valor"
                  style={{
                    fontSize: 15,
                    color: 'var(--ardosia)',
                    fontWeight: 600,
                  }}
                >
                  Quanto você quer ter guardado no fim do mês:
                </label>
                <div className={styles.linhaEntradaMeta}>
                  <input
                    id="input-meta-valor"
                    type="text"
                    inputMode="decimal"
                    placeholder={
                      estado.meta > 0
                        ? `Atual: ${formatarMoeda(estado.meta)}`
                        : 'Ex: 2000'
                    }
                    value={metaDigitada}
                    onChange={(e) => {
                      setMetaDigitada(e.target.value);
                      if (avisoMeta.includes('Digite um valor')) {
                        setAvisoMeta(
                          'Quanto você deseja guardar no fim do mês.'
                        );
                      }
                    }}
                    className={styles.inputMeta}
                    aria-label="Valor da meta de saldo em reais"
                  />
                  <button type="submit" className={styles.btnSalvarMeta}>
                    Salvar meta
                  </button>
                </div>

                <span role="status" className={styles.statusMeta}>
                  {avisoMeta}
                </span>

                <div className={styles.destaqueMeta}>
                  {estado.meta > 0 && (
                    <div style={{ marginBottom: 4, fontWeight: 700 }}>
                      Meta definida: {formatarMoeda(estado.meta)}
                    </div>
                  )}
                  {/* Sem meta, não há com o que comparar (#140) */}
                  {estado.meta <= 0
                    ? 'Você ainda não definiu uma meta.'
                    : saldoDisponivelCentavos >= estado.meta
                      ? 'Seu saldo disponível está acima da meta do mês.'
                      : `Faltam ${formatarMoeda(
                          estado.meta - saldoDisponivelCentavos
                        )} para você alcançar sua meta.`}
                </div>
              </form>
            </section>

            {/* Gráfico de Evolução do Saldo */}
            <section className={styles.card} aria-labelledby="titulo-grafico">
              <h2 id="titulo-grafico" className={styles.tituloCard}>
                Seu saldo no mês
              </h2>
              <GraficoSaldo
                pontos={pontos}
                meta={estado.meta}
                diasNoMes={hoje.diasNoMes}
              />
            </section>

            {/* Últimos Valores Anotados (conectados em tempo real) */}
            <section
              className={styles.card}
              aria-labelledby="titulo-ultimos-gastos"
            >
              <div className={styles.tituloCard}>
                <h2
                  id="titulo-ultimos-gastos"
                  style={{ fontSize: 20, margin: 0 }}
                >
                  Últimos valores anotados
                </h2>
                <button
                  type="button"
                  className={styles.linkVerTodas}
                  onClick={() => navegar('/anotar-gasto')}
                >
                  + Anotar novo
                </button>
              </div>

              <div className={styles.listaGastos}>
                {ultimosGastos.length === 0 ? (
                  <p
                    style={{
                      fontSize: 16,
                      color: 'var(--ardosia)',
                      margin: '16px 0',
                    }}
                  >
                    Nenhum gasto anotado ainda neste mês.
                  </p>
                ) : (
                  ultimosGastos.map((item) => {
                    const ehEntrada = item.tipo === 'entrada';
                    const quando =
                      item.dia === hoje.dia
                        ? 'Hoje'
                        : item.dia === hoje.dia - 1
                          ? 'Ontem'
                          : `Dia ${item.dia}`;

                    return (
                      <div key={item.id} className={styles.itemGasto}>
                        <div className={styles.infoGasto}>
                          <div className={styles.iconeGasto} aria-hidden="true">
                            {obterIcone(item.categoria)}
                          </div>
                          <div className={styles.textoGasto}>
                            <div className={styles.nomeGasto}>
                              {item.categoria}
                            </div>
                            <div className={styles.dataGasto}>{quando}</div>
                          </div>
                        </div>
                        <div className={styles.acoesGasto}>
                          <strong
                            className={styles.valorGasto}
                            style={{
                              color: ehEntrada
                                ? 'var(--sucesso-texto)'
                                : 'var(--erro-texto)',
                            }}
                          >
                            {ehEntrada ? '+' : '−'}{' '}
                            {formatarMoeda(item.centavos)}
                          </strong>
                          {!ehEntrada && (
                            <button
                              type="button"
                              className={styles.btnApagarGasto}
                              onClick={() => setGastoParaExcluir(item)}
                              aria-label={`Apagar gasto de ${item.categoria}`}
                              title="Apagar este gasto"
                            >
                              <IconTrash size={18} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Acesso ao Perfil de Acompanhante Familiar (RF06 / #175) */}
            <section
              className={styles.card}
              aria-labelledby="titulo-acompanhante-inicio"
            >
              <div className={styles.tituloCard}>
                <h2
                  id="titulo-acompanhante-inicio"
                  style={{ fontSize: 20, margin: 0 }}
                >
                  Acompanhante familiar
                </h2>
              </div>
              <p
                style={{
                  color: 'var(--ardosia)',
                  fontSize: 16,
                  lineHeight: 1.5,
                  margin: '8px 0 14px',
                }}
              >
                Convide um familiar de confiança para ajudar nas suas contas ou
                acesse a conta de quem convidou você.
              </p>
              <button
                type="button"
                className={styles.linkVerTodas}
                onClick={() => navegar('/acompanhante')}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                Gerenciar acompanhante
              </button>
              <a
                href="/privacidade"
                onClick={(e) => {
                  e.preventDefault();
                  navegar('/privacidade');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  minHeight: 48,
                  marginTop: 8,
                  color: 'var(--violeta-profundo)',
                  fontWeight: 700,
                  fontSize: 16,
                  textDecoration: 'underline',
                }}
              >
                Privacidade e segurança dos seus dados
              </a>
            </section>
          </div>
        </div>
      </main>

      {/* Modal de Confirmação para Exclusão de Gasto (RF10 / #68) */}
      {gastoParaExcluir && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-excluir"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setErroExclusao(null);
              setGastoParaExcluir(null);
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(26, 26, 46, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            overflowY: 'auto',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 20,
              padding: 24,
              maxWidth: 400,
              width: '100%',
              margin: 'auto',
              maxHeight: 'calc(100vh - 32px)',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '0 8px 30px rgba(0,0,0,0.2)',
            }}
          >
            <h2
              id="titulo-modal-excluir"
              style={{
                fontSize: 20,
                margin: 0,
                color: 'var(--grafite-noturno)',
              }}
            >
              Tem certeza?
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 16,
                color: 'var(--ardosia)',
                lineHeight: 1.5,
              }}
            >
              Deseja realmente apagar o gasto de{' '}
              <strong>{gastoParaExcluir.categoria}</strong> no valor de{' '}
              <strong>{formatarMoeda(gastoParaExcluir.centavos)}</strong>?
            </p>
            {erroExclusao && (
              <AlertaStatus tipo="erro">{erroExclusao}</AlertaStatus>
            )}
            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await removerLancamento(gastoParaExcluir.id);
                    setErroExclusao(null);
                    setMensagemSucesso(
                      `Gasto de ${formatarMoeda(gastoParaExcluir.centavos)} com ${gastoParaExcluir.categoria} apagado.`
                    );
                    setGastoParaExcluir(null);
                  } catch {
                    setErroExclusao(
                      'Não foi possível apagar agora. Tente de novo em instantes.'
                    );
                  }
                }}
                style={{
                  flex: 1,
                  minHeight: 48,
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 12,
                  fontSize: 16,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Sim, apagar
              </button>
              <button
                type="button"
                onClick={() => {
                  setErroExclusao(null);
                  setGastoParaExcluir(null);
                }}
                style={{
                  flex: 1,
                  minHeight: 48,
                  backgroundColor: '#F3F4F6',
                  color: 'var(--grafite-noturno)',
                  border: '2px solid #D1D5DB',
                  borderRadius: 12,
                  fontSize: 16,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
