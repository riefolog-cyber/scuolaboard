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
});
