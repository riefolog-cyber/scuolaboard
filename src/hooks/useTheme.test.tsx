// hooks/useTheme.test.tsx — copertura hook tema chiaro/scuro con persistenza localStorage.
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { useTheme } from './useTheme.ts';
import { THEME_KEY } from '../utils/theme.ts';

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

function Probe() {
  const { theme, isLight, toggleTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="isLight">{String(isLight)}</span>
      <button type="button" onClick={toggleTheme}>
        toggle
      </button>
      <button type="button" onClick={() => setTheme('light')}>
        setLight
      </button>
      <button type="button" onClick={() => setTheme('dark')}>
        setDark
      </button>
    </div>
  );
}

describe('useTheme', () => {
  it('legge la preferenza iniziale da localStorage e la applica al DOM', () => {
    localStorage.setItem(THEME_KEY, 'light');
    render(<Probe />);
    expect(screen.getByTestId('theme').textContent).toBe('light');
    expect(screen.getByTestId('isLight').textContent).toBe('true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('toggleTheme alterna light/dark persistendo in localStorage', () => {
    localStorage.setItem(THEME_KEY, 'dark');
    render(<Probe />);
    expect(screen.getByTestId('theme').textContent).toBe('dark');
    expect(screen.getByTestId('isLight').textContent).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'toggle' }));
    expect(screen.getByTestId('theme').textContent).toBe('light');
    expect(screen.getByTestId('isLight').textContent).toBe('true');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: 'toggle' }));
    expect(screen.getByTestId('theme').textContent).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('setTheme imposta direttamente il tema scelto', () => {
    localStorage.setItem(THEME_KEY, 'dark');
    render(<Probe />);
    fireEvent.click(screen.getByRole('button', { name: 'setLight' }));
    expect(screen.getByTestId('theme').textContent).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: 'setDark' }));
    expect(screen.getByTestId('theme').textContent).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
  });
});
