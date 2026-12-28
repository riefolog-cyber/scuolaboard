// QuizBuilder.test.tsx — copertura UI per builder quiz, timer clamped e import file JSON/HTML.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { useState } from 'react';
import QuizBuilder from './QuizBuilder.tsx';
import { MAX_IMPORT_BYTES } from '../quiz-import.ts';

afterEach(cleanup);

function Harness({
  initialForm = { quizTimer: 10, quizDomande: [] as any[] },
  onOpenAi = () => {},
}: {
  initialForm?: { quizTimer: number; quizDomande: any[] };
  onOpenAi?: (_v: boolean) => void;
}) {
  const [form, setForm] = useState(initialForm);
  return (
    <div>
      <QuizBuilder form={form} setForm={setForm} setShowAiQuizGen={onOpenAi} />
      <pre data-testid="form-json">{JSON.stringify(form)}</pre>
    </div>
  );
}

describe('QuizBuilder', () => {
  it('aggiunge domande, modifica testo/opzioni, segna corretta e rimuove', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: '+ Aggiungi domanda' }));

    fireEvent.input(screen.getByLabelText('Testo della domanda'), { target: { value: 'Quanto fa 2+2?' } });
    fireEvent.input(screen.getByLabelText('Opzione 1'), { target: { value: '3' } });
    fireEvent.input(screen.getByLabelText('Opzione 2'), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Segna come risposta corretta 2' }));

    const state = JSON.parse(screen.getByTestId('form-json').textContent || '{}');
    expect(state.quizDomande).toHaveLength(1);
    expect(state.quizDomande[0].testo).toBe('Quanto fa 2+2?');
    expect(state.quizDomande[0].opzioni[1]).toBe('4');
    expect(state.quizDomande[0].corretta).toBe('1');

    fireEvent.click(screen.getByRole('button', { name: /Rimuovi domanda/i }));
    const afterDel = JSON.parse(screen.getByTestId('form-json').textContent || '{}');
    expect(afterDel.quizDomande).toHaveLength(0);
  });

  it('supporta domande vero/falso e aperta', () => {
    render(
      <Harness
        initialForm={{
          quizTimer: 10,
          quizDomande: [
            { tipo: 'verofalso', testo: 'La Terra è tonda', corretta: '' },
            { tipo: 'aperta', testo: 'Spiega la fotosintesi' },
          ],
        }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Vero' }));
    expect(screen.getByRole('button', { name: 'Vero' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/L'AI valuterà punti di forza/)).toBeTruthy();

    const state = JSON.parse(screen.getByTestId('form-json').textContent || '{}');
    expect(state.quizDomande[0].corretta).toBe('Vero');
  });

  it('applica clamp al timer quiz (1..120, fallback 10) e apre il generatore AI', () => {
    const onOpenAi = vi.fn();
    render(<Harness onOpenAi={onOpenAi} />);
    const timer = screen.getByLabelText('Minuti del timer quiz');

    fireEvent.input(timer, { target: { value: '25' } });
    expect(JSON.parse(screen.getByTestId('form-json').textContent || '{}').quizTimer).toBe(25);

    fireEvent.input(timer, { target: { value: '0' } });
    expect(JSON.parse(screen.getByTestId('form-json').textContent || '{}').quizTimer).toBe(1);

    fireEvent.input(timer, { target: { value: '999' } });
    expect(JSON.parse(screen.getByTestId('form-json').textContent || '{}').quizTimer).toBe(120);

    fireEvent.input(timer, { target: { value: '' } });
    expect(JSON.parse(screen.getByTestId('form-json').textContent || '{}').quizTimer).toBe(10);

    fireEvent.click(screen.getByRole('button', { name: /Genera con AI/ }));
    expect(onOpenAi).toHaveBeenCalledWith(true);
  });

  it('gestisce import file troppo grande, JSON valido (senza flag ai) e file invalido', async () => {
    render(<Harness />);
    const fileInput = screen.getByLabelText('Importa quiz da file JSON o HTML');

    // File oltre il limite
    const bigFile = new File(['x'], 'big.json', { type: 'application/json' });
    Object.defineProperty(bigFile, 'size', { value: MAX_IMPORT_BYTES + 1024 });
    fireEvent.change(fileInput, { target: { files: [bigFile] } });
    expect(screen.getByRole('status').textContent).toContain('File troppo grande');

    // JSON valido con 1 domanda buona + 1 scartata
    const payload = JSON.stringify({
      domande: [
        { tipo: 'multipla', testo: 'Capitale d Italia?', opzioni: ['Roma', 'Milano'], corretta: 0 },
        { tipo: 'multipla', testo: '', opzioni: ['A'], corretta: 0 },
      ],
    });
    const validFile = new File([payload], 'quiz.json', { type: 'application/json' });
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toContain('1 domande importate');
    });
    const afterImport = JSON.parse(screen.getByTestId('form-json').textContent || '{}');
    expect(afterImport.quizDomande).toHaveLength(1);
    expect(afterImport.quizDomande[0].ai).toBeUndefined();

    // JSON/testo non valido
    const badFile = new File(['non valido {{{'], 'bad.json', { type: 'application/json' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toContain('⚠️');
    });
  });
});
