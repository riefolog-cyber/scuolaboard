// QuizBuilder.test.tsx — Test sicurezza anti-DoS su import file quiz (>500 KB)
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import QuizBuilder from './QuizBuilder.tsx';

describe('QuizBuilder', () => {
  const origFileReader = (globalThis as any).FileReader;

  afterEach(() => {
    cleanup();
    (globalThis as any).FileReader = origFileReader;
    vi.restoreAllMocks();
  });

  it('rifiuta file oltre 500 KB prima di avviare FileReader.readAsText', () => {
    const readSpy = vi.fn();
    (globalThis as any).FileReader = function MockFileReader(this: any) {
      this.readAsText = readSpy;
    };
    const { getByLabelText, getByRole } = render(
      <QuizBuilder
        form={{ quizDomande: [], quizTimer: 10 }}
        setForm={vi.fn()}
        S={{}}
        setShowAiQuizGen={vi.fn()}
      />
    );
    const input = getByLabelText('Importa quiz da file JSON o HTML');
    const bigFile = new File(['x'], 'enorme.json', { type: 'application/json' });
    Object.defineProperty(bigFile, 'size', { value: 600 * 1024 });

    fireEvent.change(input, { target: { files: [bigFile] } });
    expect(readSpy).not.toHaveBeenCalled();
    expect(getByRole('status').textContent).toContain('File troppo grande');
  });

  it('esegue clamping del timer quiz tra 1 e 120 minuti', () => {
    const setForm = vi.fn();
    const { getByLabelText } = render(
      <QuizBuilder form={{ quizDomande: [], quizTimer: 10 }} setForm={setForm} S={{}} setShowAiQuizGen={vi.fn()} />
    );
    const timerInput = getByLabelText('Minuti del timer quiz');

    fireEvent.input(timerInput, { target: { value: '-5' } });
    const lowNext = setForm.mock.calls[0][0]({ quizTimer: 10 });
    expect(lowNext.quizTimer).toBe(1);

    fireEvent.input(timerInput, { target: { value: '999' } });
    const highNext = setForm.mock.calls[1][0]({ quizTimer: 10 });
    expect(highNext.quizTimer).toBe(120);
  });

  it('espone aria-pressed sulle risposte corrette di domande multiple e vero/falso', () => {
    const { getByLabelText, getByRole } = render(
      <QuizBuilder
        form={{
          quizTimer: 10,
          quizDomande: [
            { tipo: 'multipla', testo: 'Q1', opzioni: ['A', 'B'], corretta: '1' },
            { tipo: 'verofalso', testo: 'Q2', opzioni: ['Vero', 'Falso'], corretta: 'Vero' },
          ],
        }}
        setForm={vi.fn()}
        S={{}}
        setShowAiQuizGen={vi.fn()}
      />
    );
    expect(getByLabelText('Segna come risposta corretta 1').getAttribute('aria-pressed')).toBe('false');
    expect(getByLabelText('Segna come risposta corretta 2').getAttribute('aria-pressed')).toBe('true');
    expect(getByRole('button', { name: 'Vero' }).getAttribute('aria-pressed')).toBe('true');
    expect(getByRole('button', { name: 'Falso' }).getAttribute('aria-pressed')).toBe('false');
  });
});
