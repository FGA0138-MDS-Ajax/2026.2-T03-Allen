import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertaStatus,
  BarraNavegacao,
  Botao,
  CampoTexto,
  IconAlert,
  IconArrowLeft,
  IconCheck,
  IconClock,
} from '../../components';
import { useNavegacao } from '../../router';
import {
  AcompanhanteAutorizado,
  ConviteRecebido,
  ErroApi,
  aceitarConviteTitular,
  convidarAcompanhante,
  entrarComoAcompanhante,
  estaAutenticado,
  listarAcompanhantes,
  listarConvitesRecebidos,
  obterTitularAtivo,
  revogarAcessoAcompanhante,
  voltarParaMinhaConta,
} from '../../servicos';
import { formatarCelular, validarCelular } from '../../utils/telefone';
import styles from './Acompanhante.module.css';

const formatarDataCurta = (iso?: string | null): string => {
  if (!iso) return '';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';
  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

export const Acompanhante: React.FC = () => {
  const { navegar } = useNavegacao();
  const navegarRef = useRef(navegar);
  navegarRef.current = navegar;

  const [telefoneConvite, setTelefoneConvite] = useState('');
  const [enviandoConvite, setEnviandoConvite] = useState(false);
  const [acompanhantes, setAcompanhantes] = useState<AcompanhanteAutorizado[]>(
    []
  );
  const [convitesRecebidos, setConvitesRecebidos] = useState<ConviteRecebido[]>(
    []
  );
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [acaoEmAndamentoId, setAcaoEmAndamentoId] = useState<string | null>(
    null
  );
  const [paraRevogar, setParaRevogar] = useState<AcompanhanteAutorizado | null>(
    null
  );
  const [titularAtivo, setTitularAtivo] = useState(() => obterTitularAtivo());

  const carregarDados = useCallback(async () => {
    if (!estaAutenticado()) {
      navegarRef.current('/entrar');
      return;
    }

    try {
      setCarregando(true);
      const [listaAcompanhantes, listaConvites] = await Promise.all([
        listarAcompanhantes(),
        listarConvitesRecebidos(),
      ]);
      setAcompanhantes(listaAcompanhantes);
      setConvitesRecebidos(listaConvites);
      setErro(null);
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) {
        navegarRef.current('/entrar');
        return;
      }
      setErro(
        e instanceof ErroApi
          ? e.detalhe
          : 'Não foi possível carregar os dados de acompanhante.'
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  useEffect(() => {
    const aoAlterarAcompanhante = () => {
      setTitularAtivo(obterTitularAtivo());
      void carregarDados();
    };
    window.addEventListener(
      'vero:acompanhante-alterado',
      aoAlterarAcompanhante
    );
    return () =>
      window.removeEventListener(
        'vero:acompanhante-alterado',
        aoAlterarAcompanhante
      );
  }, [carregarDados]);

  useEffect(() => {
    if (!paraRevogar) return;
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        setParaRevogar(null);
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [paraRevogar]);

  const enviarConvite = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setErro(null);
    setSucesso(null);

    if (!validarCelular(telefoneConvite)) {
      setErro(
        'Digite um número de celular válido com DDD (ex.: (61) 99999-8888).'
      );
      return;
    }

    setEnviandoConvite(true);
    try {
      const resposta = await convidarAcompanhante(telefoneConvite);
      setSucesso(resposta.mensagem);
      setTelefoneConvite('');
      await carregarDados();
    } catch (e) {
      setErro(
        e instanceof ErroApi
          ? e.detalhe
          : 'Não foi possível enviar o convite agora. Tente de novo.'
      );
    } finally {
      setEnviandoConvite(false);
    }
  };

  const confirmarRevogacao = async () => {
    if (!paraRevogar) return;
    const alvo = paraRevogar;
    setAcaoEmAndamentoId(alvo.id);
    setErro(null);
    setSucesso(null);
    try {
      const resposta = await revogarAcessoAcompanhante(alvo.id);
      setAcompanhantes((ant) => ant.filter((item) => item.id !== alvo.id));
      setSucesso(
        resposta.mensagem || `Acesso de ${alvo.usuario} revogado com sucesso.`
      );
    } catch (e) {
      setErro(
        e instanceof ErroApi
          ? e.detalhe
          : 'Não foi possível revogar o acesso agora.'
      );
    } finally {
      setAcaoEmAndamentoId(null);
      setParaRevogar(null);
    }
  };

  const aceitarConvite = async (convite: ConviteRecebido) => {
    setAcaoEmAndamentoId(convite.id_titular);
    setErro(null);
    setSucesso(null);
    try {
      const resposta = await aceitarConviteTitular(convite.id_titular);
      setSucesso(
        resposta.mensagem ||
          `Você agora tem acesso à conta de ${convite.nome_titular}.`
      );
      await carregarDados();
    } catch (e) {
      setErro(
        e instanceof ErroApi
          ? e.detalhe
          : 'Não foi possível aceitar o convite agora.'
      );
    } finally {
      setAcaoEmAndamentoId(null);
    }
  };

  const acessarContaTitular = async (convite: ConviteRecebido) => {
    setAcaoEmAndamentoId(convite.id_titular);
    setErro(null);
    setSucesso(null);
    try {
      await entrarComoAcompanhante(convite.id_titular, convite.nome_titular);
      setTitularAtivo({ id: convite.id_titular, nome: convite.nome_titular });
      navegar('/inicio');
    } catch (e) {
      setErro(
        e instanceof ErroApi
          ? e.detalhe
          : 'Não foi possível abrir a conta do titular agora.'
      );
    } finally {
      setAcaoEmAndamentoId(null);
    }
  };

  const aoVoltarMinhaConta = () => {
    voltarParaMinhaConta();
    setTitularAtivo(null);
    setSucesso('Você voltou para a sua própria conta no Vero.');
    void carregarDados();
  };

  return (
    <div className={styles.pageWrapper}>
      <BarraNavegacao rotaAtiva="/acompanhante" />

      <main className={styles.pageContainer}>
        <div className={styles.cabecalho}>
          <button
            type="button"
            className={styles.btnVoltar}
            onClick={() => navegar('/inicio')}
          >
            <IconArrowLeft size={20} aria-hidden="true" />
            <span>Voltar ao Início</span>
          </button>

          <h1 className={styles.tituloPrincipal}>Acompanhante familiar</h1>
          <p className={styles.subtituloPrincipal}>
            Convide um familiar de confiança para ajudar a acompanhar suas
            contas e gastos, ou acesse a conta de quem convidou você.
          </p>
        </div>

        {titularAtivo && (
          <section
            className={styles.cardModoAcompanhante}
            aria-label="Conta sendo acompanhada no momento"
          >
            <div className={styles.textoModoAcompanhante}>
              <strong>
                Você está acompanhando a conta de {titularAtivo.nome}.
              </strong>
              <span>
                Para convidar ou revogar pessoas na sua própria conta, volte
                primeiro para o seu perfil.
              </span>
            </div>
            <Botao variant="secondary" onClick={aoVoltarMinhaConta}>
              Voltar para minha conta
            </Botao>
          </section>
        )}

        {sucesso && <AlertaStatus tipo="sucesso">{sucesso}</AlertaStatus>}
        {erro && <AlertaStatus tipo="erro">{erro}</AlertaStatus>}

        <div className={styles.gridSecoes}>
          {/* Seção 1: Convidar acompanhante */}
          <section
            className={styles.card}
            aria-labelledby="titulo-convidar-acompanhante"
          >
            <h2 id="titulo-convidar-acompanhante" className={styles.tituloCard}>
              Convidar uma pessoa de confiança
            </h2>
            <p className={styles.descricaoCard}>
              Digite o número de celular da pessoa (ela precisa ter conta no
              Vero). O acesso só começa depois que ela aceitar o convite.
            </p>

            <form className={styles.formConvite} onSubmit={enviarConvite}>
              <CampoTexto
                rotulo="Celular do familiar"
                type="tel"
                inputMode="numeric"
                placeholder="(61) 99999-8888"
                value={telefoneConvite}
                onChange={(e) => {
                  setTelefoneConvite(formatarCelular(e.target.value));
                  setErro(null);
                }}
                autoComplete="tel"
              />

              <Botao
                type="submit"
                variant="primary"
                fullWidth
                disabled={enviandoConvite || Boolean(titularAtivo)}
              >
                {enviandoConvite ? 'Enviando convite...' : 'Enviar convite'}
              </Botao>
            </form>
          </section>

          {/* Seção 2: Acompanhantes autorizados na minha conta */}
          <section
            className={styles.card}
            aria-labelledby="titulo-pessoas-autorizadas"
          >
            <h2 id="titulo-pessoas-autorizadas" className={styles.tituloCard}>
              Quem acompanha a sua conta
            </h2>
            <p className={styles.descricaoCard}>
              Você pode tirar o acesso de qualquer acompanhante na hora em que
              quiser.
            </p>

            {carregando ? (
              <p className={styles.estadoVazio}>Carregando lista...</p>
            ) : acompanhantes.length === 0 ? (
              <p className={styles.estadoVazio}>
                Nenhuma pessoa está autorizada na sua conta no momento.
              </p>
            ) : (
              <ul className={styles.listaPessoas}>
                {acompanhantes.map((item) => (
                  <li key={item.id} className={styles.itemPessoa}>
                    <div className={styles.infoPessoa}>
                      <strong className={styles.nomePessoa}>
                        {item.usuario}
                      </strong>
                      <span className={styles.badgeAutorizado}>
                        <IconCheck size={16} aria-hidden="true" />
                        <span>
                          {item.pode_editar
                            ? 'Pode ver, anotar e editar'
                            : 'Somente visualização'}
                        </span>
                      </span>
                      {item.data_aceite && (
                        <span className={styles.metaData}>
                          Autorizado em {formatarDataCurta(item.data_aceite)}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      className={styles.btnRevogar}
                      onClick={() => setParaRevogar(item)}
                      disabled={
                        acaoEmAndamentoId === item.id || Boolean(titularAtivo)
                      }
                      aria-label={`Revogar acesso de ${item.usuario}`}
                    >
                      <IconAlert size={18} aria-hidden="true" />
                      <span>Revogar acesso</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Seção 3: Convites recebidos e acesso à conta do titular */}
          <section
            className={styles.card}
            aria-labelledby="titulo-convites-recebidos"
          >
            <h2 id="titulo-convites-recebidos" className={styles.tituloCard}>
              Contas que convidaram você
            </h2>
            <p className={styles.descricaoCard}>
              Aceite o convite para ajudar um familiar ou toque em acessar para
              ver e registrar gastos na conta dele.
            </p>

            {carregando ? (
              <p className={styles.estadoVazio}>Carregando convites...</p>
            ) : convitesRecebidos.length === 0 ? (
              <p className={styles.estadoVazio}>
                Você ainda não recebeu convites para acompanhar outra conta.
              </p>
            ) : (
              <ul className={styles.listaPessoas}>
                {convitesRecebidos.map((convite) => {
                  const pendente = convite.status === 'pendente';
                  const ocupado = acaoEmAndamentoId === convite.id_titular;
                  return (
                    <li key={convite.id_titular} className={styles.itemPessoa}>
                      <div className={styles.infoPessoa}>
                        <strong className={styles.nomePessoa}>
                          {convite.nome_titular}
                        </strong>
                        {pendente ? (
                          <span className={styles.badgePendente}>
                            <IconClock size={16} aria-hidden="true" />
                            <span>Aguardando sua confirmação</span>
                          </span>
                        ) : (
                          <span className={styles.badgeAutorizado}>
                            <IconCheck size={16} aria-hidden="true" />
                            <span>Acesso liberado</span>
                          </span>
                        )}
                        <span className={styles.metaData}>
                          Convite em {formatarDataCurta(convite.data_convite)}
                        </span>
                      </div>

                      {pendente ? (
                        <button
                          type="button"
                          className={styles.btnAceitar}
                          onClick={() => aceitarConvite(convite)}
                          disabled={ocupado}
                        >
                          <IconCheck size={18} aria-hidden="true" />
                          <span>
                            {ocupado
                              ? 'Confirmando...'
                              : 'Autorizar e aceitar convite'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={styles.btnAcessar}
                          onClick={() => acessarContaTitular(convite)}
                          disabled={ocupado}
                        >
                          <span>
                            {ocupado
                              ? 'Abrindo conta...'
                              : `Acessar conta de ${convite.nome_titular}`}
                          </span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>

      {paraRevogar && (
        <div
          className={styles.overlayModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-revogar"
        >
          <div className={styles.modalCard}>
            <h2 id="titulo-modal-revogar" className={styles.modalTitulo}>
              Tem certeza que deseja revogar o acesso?
            </h2>
            <p className={styles.modalTexto}>
              <strong>{paraRevogar.usuario}</strong> deixará de ver e alterar os
              seus lançamentos imediatamente. Você poderá convidar essa pessoa
              de novo quando quiser.
            </p>
            <div className={styles.modalAcoes}>
              <button
                type="button"
                className={styles.btnConfirmarRevogar}
                onClick={confirmarRevogacao}
                disabled={acaoEmAndamentoId === paraRevogar.id}
              >
                {acaoEmAndamentoId === paraRevogar.id
                  ? 'Revogando...'
                  : 'Sim, revogar acesso'}
              </button>
              <button
                type="button"
                className={styles.btnCancelarModal}
                onClick={() => setParaRevogar(null)}
                disabled={acaoEmAndamentoId === paraRevogar.id}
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
