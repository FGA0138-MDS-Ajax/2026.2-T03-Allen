import React from 'react';
import { Botao, IconLock } from '../../components';
import { useNavegacao } from '../../router';
import { estaAutenticado } from '../../servicos';
import logoVero from '../../assets/logoVero';
import styles from './Privacidade.module.css';

export const Privacidade: React.FC = () => {
  const { navegar } = useNavegacao();

  const voltar = () => {
    navegar(estaAutenticado() ? '/contas' : '/boas-vindas');
  };

  return (
    <div className={styles.pageContainer}>
      <header className={styles.navbar}>
        <a
          href="/"
          className={styles.brandLogo}
          onClick={(e) => {
            e.preventDefault();
            voltar();
          }}
          aria-label="Vero - Voltar ao início"
        >
          <img src={logoVero} alt="" className={styles.logoImagem} />
        </a>
      </header>

      <main className={styles.conteudo}>
        <span className={styles.badge}>
          <IconLock size={18} />
          <span>Seus dados protegidos (LGPD)</span>
        </span>

        <h1 className={styles.titulo}>Privacidade e segurança no Vero</h1>

        <p className={styles.intro}>
          No Vero, você controla o seu dinheiro e os seus dados. Explicamos
          aqui, de forma simples, o que guardamos e como protegemos suas
          informações.
        </p>

        <section className={styles.secao} aria-labelledby="sec-dados">
          <h2 id="sec-dados" className={styles.subtitulo}>
            1. Quais dados o Vero guarda
          </h2>
          <ul className={styles.lista}>
            <li>
              <strong>Cadastro:</strong> seu nome, número de celular com DDD e
              e-mail (usado para recuperar seu PIN caso você esqueça).
            </li>
            <li>
              <strong>Finanças anotadas por você:</strong> seus gastos, entradas
              de dinheiro, contas a pagar, metas e investimentos registrados no
              aplicativo ou pelo WhatsApp.
            </li>
          </ul>
        </section>

        <section className={styles.secao} aria-labelledby="sec-acesso">
          <h2 id="sec-acesso" className={styles.subtitulo}>
            2. Como protegemos seu acesso
          </h2>
          <ul className={styles.lista}>
            <li>
              <strong>PIN de 4 números:</strong> seu PIN nunca é guardado como
              texto. Ele passa por uma proteção criptográfica antes de ser
              salvo.
            </li>
            <li>
              <strong>Digital ou rosto:</strong> quando você ativa a entrada por
              biometria, sua digital ou seu rosto continuam apenas no seu
              celular. O Vero guarda somente uma chave pública de confirmação.
            </li>
            <li>
              <strong>Conexão segura:</strong> todas as informações trafegam com
              criptografia entre o seu aparelho e o servidor.
            </li>
          </ul>
        </section>

        <section className={styles.secao} aria-labelledby="sec-whatsapp">
          <h2 id="sec-whatsapp" className={styles.subtitulo}>
            3. Áudios e fotos enviados no WhatsApp
          </h2>
          <ul className={styles.lista}>
            <li>
              <strong>Áudios:</strong> o áudio é transformado em texto para
              anotar seu gasto ou entrada e descartado logo depois.
            </li>
            <li>
              <strong>Fotos de recibos e contas:</strong> a imagem é lida por
              inteligência artificial apenas para identificar o valor, o lugar e
              o vencimento, sem ficar armazenada depois do registro.
            </li>
          </ul>
        </section>

        <section className={styles.secao} aria-labelledby="sec-acompanhante">
          <h2 id="sec-acompanhante" className={styles.subtitulo}>
            4. Pessoa de confiança (Acompanhante)
          </h2>
          <p className={styles.texto}>
            Você escolhe se quer convidar um familiar ou amigo de confiança.
            Você define se essa pessoa pode apenas consultar ou também ajudar a
            anotar suas contas, e pode cancelar o acesso na hora que quiser pela
            tela de Acompanhante.
          </p>
        </section>

        <section className={styles.secao} aria-labelledby="sec-direitos">
          <h2 id="sec-direitos" className={styles.subtitulo}>
            5. Seus direitos (LGPD)
          </h2>
          <p className={styles.texto}>
            Pela Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você pode
            consultar, corrigir ou solicitar a exclusão dos seus dados a
            qualquer momento. Para exercer seus direitos ou tirar dúvidas, entre
            em contato com a equipe do Vero pelo canal oficial do projeto.
          </p>
        </section>

        <div className={styles.acoes}>
          <Botao variant="primary" fullWidth onClick={voltar}>
            Voltar para o Vero
          </Botao>
        </div>
      </main>
    </div>
  );
};
