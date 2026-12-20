// LoginScreen.test.jsx — Tests for Login Screen
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

import LoginScreen from './LoginScreen.tsx';

describe('LoginScreen', () => {
  let $: any;

  beforeEach(() => {
    $ = {
      loginGoogle: vi.fn(),
    };
  });

  function renderLogin(props = {}) {
    const merged = Object.assign({}, $, props);
    return render(React.createElement(LoginScreen, { $: merged }));
  }

  it('renders the SCUOLA BOARD branding', () => {
    renderLogin();
    expect(screen.getByText('SCUOLA')).toBeInTheDocument();
    expect(screen.getByText('BOARD')).toBeInTheDocument();
  });

  it('renders the tagline', () => {
    renderLogin();
    expect(screen.getByText('Bacheca digitale interattiva con AI')).toBeInTheDocument();
  });

  it('renders the Google login button', () => {
    renderLogin();
    const btn = screen.getByRole('button', { name: /Accedi con Google/i });
    expect(btn).toBeInTheDocument();
  });

  it('calls loginGoogle on button click', () => {
    renderLogin();
    const btn = screen.getByRole('button', { name: /Accedi con Google/i });
    fireEvent.click(btn);
    expect($.loginGoogle).toHaveBeenCalled();
  });

  it('renders feature badges', () => {
    renderLogin();
    expect(screen.getByText('🤖 AI integrata')).toBeInTheDocument();
    expect(screen.getByText('🗳️ Sondaggi')).toBeInTheDocument();
    expect(screen.getByText('🧩 Quiz')).toBeInTheDocument();
    expect(screen.getByText('💬 Commenti')).toBeInTheDocument();
  });

  it('renders security message', () => {
    renderLogin();
    expect(screen.getByText('🔒 Accesso sicuro tramite Google')).toBeInTheDocument();
  });

  it('mostra il pannello "Come accedere" con il dominio scuola', () => {
    renderLogin();
    expect(screen.getByText('💡 Come accedere')).toBeInTheDocument();
    expect(screen.getByText(/@ferrarisfermiclass\.it/)).toBeInTheDocument();
  });

  it('mostra il suggerimento per il popup bloccato', () => {
    renderLogin();
    expect(screen.getByText(/Il popup non si apre/)).toBeInTheDocument();
  });

  it('mostra il banner di errore quando authErr è impostato', () => {
    renderLogin({ authErr: 'Impossibile caricare il tuo profilo: database non raggiungibile.' });
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/database non raggiungibile/)).toBeInTheDocument();
  });

  it('nessun banner di errore senza authErr', () => {
    renderLogin();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders graduation cap emoji', () => {
    renderLogin();
    expect(screen.getByText('🎓')).toBeInTheDocument();
  });

  it('mostra il selettore tema quando toggleTheme è presente e lo invoca al click', () => {
    const toggleTheme = vi.fn();
    renderLogin({ toggleTheme, isLight: false });
    const btn = screen.getByRole('button', { name: /Passa a tema chiaro/i });
    fireEvent.click(btn);
    expect(toggleTheme).toHaveBeenCalledTimes(1);
  });
});
