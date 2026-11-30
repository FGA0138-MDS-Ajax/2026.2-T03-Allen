import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { RouterProvider } from '../../router';
import { Privacidade } from './Privacidade';

describe('Página Privacidade', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/privacidade');
  });

  it('exibe o título e todas as seções de privacidade e LGPD em linguagem simples', () => {
    render(
      <RouterProvider>
        <Privacidade />
      </RouterProvider>
    );

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Privacidade e segurança no Vero/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /1\. Quais dados o Vero guarda/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /2\. Como protegemos seu acesso/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /3\. Áudios e fotos enviados no WhatsApp/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /4\. Pessoa de confiança \(Acompanhante\)/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /5\. Seus direitos \(LGPD\)/i })
    ).toBeInTheDocument();
  });

  it('volta para boas-vindas quando o usuário não está autenticado', async () => {
    const user = userEvent.setup();
    render(
      <RouterProvider>
        <Privacidade />
      </RouterProvider>
    );

    await user.click(
      screen.getByRole('button', { name: /Voltar para o Vero/i })
    );
    expect(window.location.pathname).toBe('/boas-vindas');
  });

  it('volta para o início quando o usuário está autenticado', async () => {
    localStorage.setItem('vero_token', 'token-teste');
    const user = userEvent.setup();
    render(
      <RouterProvider>
        <Privacidade />
      </RouterProvider>
    );

    await user.click(
      screen.getByRole('button', { name: /Voltar para o Vero/i })
    );
    expect(window.location.pathname).toBe('/inicio');
  });
});
