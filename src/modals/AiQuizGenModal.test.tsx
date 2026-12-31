// AiQuizGenModal.test.tsx — copertura UI per fase input, anteprima, rigenerazione e scartate.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { useState } from 'react';
import AiQuizGenModal from './AiQuizGenModal.tsx';

afterEach(cleanup);

function Harness({
  initialAqg,
  onGenerate = vi.fn(),
  onRegen = vi.fn(),
  onConfirm = vi.fn(),
  onClose = vi.fn(),
}: {
  initialAqg: any;
  onGenerate?: any;
  onRegen?: any;
  onConfirm?: any;
  onClose?: any;
}) {
  const [aqg, setAqg] = useState(initialAqg);
  return (
    <AiQuizGenModal
      showAiQuizGen={true}
      setShowAiQuizGen={onClose}
      aqg={aqg}
      setAqg={setAqg}
      aiGenerateQuiz={onGenerate}
      aiRigenDomanda={onRegen}
      aiConfirmaQuiz={onConfirm}
    />
  );
}

describe('AiQuizGenModal', () => {
  it('non renderizza nulla quando showAiQuizGen è false', () => {
    const { container } = render(
      <AiQuizGenModal showAiQuizGen={false} setShowAiQuizGen={vi.fn()} aqg={{}} setAqg={vi.fn()} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('fase input: compila testo, cambia tipo/numero e avvia generazione', () => {
    const onGenerate = vi.fn();
    const onClose = vi.fn();
    render(
      <Harness
        initialAqg={{ testo: '', tipo: 'multipla', numDom: 4, loading: false, err: '', anteprima: null, regenIdx: null, scartate: [] }}
        onGenerate={onGenerate}
        onClose={onClose}
      />
    );

    const textarea = screen.getByLabelText('Testo sorgente per generare il quiz');
    fireEvent.input(textarea, { target: { value: 'La fotosintesi clorofilliana produce ossigeno.' } });

    const btnVf = screen.getByRole('button', { name: /Vero \/ Falso/i });
    fireEvent.click(btnVf);
    expect(btnVf).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Risposta aperta/i }));
    fireEvent.click(screen.getByRole('button', { name: /Scelta multipla/i }));

    fireEvent.click(screen.getByRole('button', { name: /Genera 4 domande/i }));
    expect(onGenerate).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Chiudi generatore quiz' }));
    expect(onClose).toHaveBeenCalledWith(false);
  });

  it('fase loading: nasconde il bottone di chiusura e mostra stato errore se presente', () => {
    render(
      <Harness
        initialAqg={{ testo: 'Testo', tipo: 'multipla', numDom: 3, loading: true, err: 'Errore AI', anteprima: null, regenIdx: null, scartate: [] }}
      />
    );
    expect(screen.queryByRole('button', { name: 'Chiudi generatore quiz' })).toBeNull();
    expect(screen.getByText(/Errore AI/)).toBeTruthy();
  });

  it('fase anteprima: mostra domande, banner scartate, rigenera, conferma e torna indietro', () => {
    const onConfirm = vi.fn();
    const onRegen = vi.fn();
    render(
      <Harness
        initialAqg={{
          testo: 'Appunti',
          tipo: 'multipla',
          numDom: 2,
          loading: false,
          err: '',
          regenIdx: null,
          scartate: [{ motivo: 'Mancano opzioni' }],
          anteprima: [
            { tipo: 'multipla', testo: 'Domanda 1?', opzioni: ['A', 'B', 'C', 'D'], corretta: '0' },
            { tipo: 'verofalso', testo: 'Domanda 2?', corretta: 'Vero' },
            { tipo: 'aperta', testo: 'Domanda 3?' },
          ],
        }}
        onConfirm={onConfirm}
        onRegen={onRegen}
      />
    );

    expect(screen.getByText(/Mancano opzioni/)).toBeTruthy();
    const btnConferma = screen.getByRole('button', { name: /Aggiungi 2 domande al quiz/i });
    expect(btnConferma).not.toBeDisabled();
    fireEvent.click(btnConferma);
    expect(onConfirm).toHaveBeenCalledTimes(1);

    const regenBtns = screen.getAllByRole('button', { name: /Rigenera/i });
    if (regenBtns.length > 0) {
      fireEvent.click(regenBtns[0]);
      expect(onRegen).toHaveBeenCalledWith(0);
    }

    fireEvent.click(screen.getByRole('button', { name: /Modifica testo/i }));
    expect(screen.getByLabelText('Testo sorgente per generare il quiz')).toBeTruthy();
  });

  it('disabilita la conferma se tutte le domande sono scartate (importabili === 0)', () => {
    render(
      <Harness
        initialAqg={{
          testo: 'Appunti',
          tipo: 'multipla',
          numDom: 1,
          loading: false,
          err: '',
          regenIdx: null,
          scartate: [{ motivo: 'Non valida' }],
          anteprima: [{ tipo: 'multipla', testo: 'Rotto?', opzioni: [], corretta: '' }],
        }}
      />
    );
    const btn = screen.getByRole('button', { name: /Nessuna domanda importabile/i });
    expect(btn).toBeDisabled();
  });
});
