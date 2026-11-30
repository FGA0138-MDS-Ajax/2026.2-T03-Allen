import React, { useEffect, useState } from 'react';
import styles from './BotaoAudio.module.css';
import { IconSpeaker, IconStop } from '../Icones/Icones';
import { criarFala, escolherVozPtBr } from '../../servicos/voz';

export interface BotaoAudioProps {
  textoParaLer: string;
  rotuloAcessivel?: string;
  className?: string;
}

export const BotaoAudio: React.FC<BotaoAudioProps> = ({
  textoParaLer,
  rotuloAcessivel = 'Ouvir mensagem',
  className = '',
}) => {
  const [falando, setFalando] = useState(false);

  // Pede a lista de vozes cedo e interrompe a fala ao sair da tela
  useEffect(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.getVoices?.();
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const executarLeitura = () => {
    if (!('speechSynthesis' in window)) {
      alert('Seu navegador não suporta leitura por áudio.');
      return;
    }

    window.speechSynthesis.cancel();

    if (falando) {
      setFalando(false);
      return;
    }

    // Mesma voz da explicação em áudio (US13): a pt-BR mais natural do aparelho
    const vozes = window.speechSynthesis.getVoices?.() ?? [];
    const utterance = criarFala(textoParaLer, escolherVozPtBr(vozes));

    utterance.onstart = () => setFalando(true);
    utterance.onend = () => setFalando(false);
    utterance.onerror = () => setFalando(false);

    window.speechSynthesis.speak(utterance);
  };

  const rotuloAtual = falando
    ? `Parar áudio: ${rotuloAcessivel}`
    : rotuloAcessivel;

  return (
    <button
      type="button"
      onClick={executarLeitura}
      className={`${styles.botaoAudio} ${falando ? styles.falando : ''} ${className}`}
      aria-label={rotuloAtual}
      title={rotuloAtual}
    >
      <span aria-hidden="true" style={{ display: 'inline-flex' }}>
        {falando ? <IconStop size={20} /> : <IconSpeaker size={20} />}
      </span>
      <span>{falando ? 'Parar' : 'Ouvir'}</span>
    </button>
  );
};
