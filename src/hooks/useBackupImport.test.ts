// useBackupImport.test.ts — Test unitari per l'hook useBackupImport
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useBackupImport, MAX_BACKUP_JSON_BYTES } from './useBackupImport.ts';

function fakeFileEvent(file: File) {
  return { target: { files: [file], value: 'backup.json' } };
}

describe('useBackupImport', () => {
  it('rifiuta file oltre 5 MB senza leggere il contenuto', () => {
    var { result } = renderHook(() => useBackupImport(vi.fn()));
    var big = new File(['{}'], 'enorme.json', { type: 'application/json' });
    Object.defineProperty(big, 'size', { value: MAX_BACKUP_JSON_BYTES + 1 });
    var textSpy = vi.fn(() => Promise.resolve('{}'));
    Object.defineProperty(big, 'text', { value: textSpy });

    act(() => {
      result.current.gestisciFileBackup(fakeFileEvent(big));
    });

    expect(result.current.importErr).toBe('File troppo grande (max 5 MB).');
    expect(result.current.importPreview).toBeNull();
    expect(textSpy).not.toHaveBeenCalled();
  });

  it('mostra errore su JSON malformato', async () => {
    var { result } = renderHook(() => useBackupImport(vi.fn()));
    var bad = new File(['{ non valido'], 'bad.json', { type: 'application/json' });

    await act(async () => {
      result.current.gestisciFileBackup(fakeFileEvent(bad));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.importErr).toBeTruthy();
    expect(result.current.importPreview).toBeNull();
  });

  it('crea anteprima valida e chiude dopo conferma riuscita', async () => {
    var importa = vi.fn(() => Promise.resolve({ importate: 1, errori: 0 }));
    var { result } = renderHook(() => useBackupImport(importa));
    var ok = new File(
      [JSON.stringify({ schemaVersion: 1, anno: '2025/2026', cards: [{ titolo: 'A', tipo: 'nota', testo: 'X' }] })],
      'ok.json',
      { type: 'application/json' }
    );

    await act(async () => {
      result.current.gestisciFileBackup(fakeFileEvent(ok));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.importPreview?.cards).toHaveLength(1);
    expect(result.current.importErr).toBeNull();

    await act(async () => {
      result.current.confermaImportazione();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(importa).toHaveBeenCalledTimes(1);
    expect(result.current.importPreview).toBeNull();
    expect(result.current.importing).toBe(false);
  });

  it('mantiene aperta l anteprima con errore se importate === 0 e errori > 0, e resetImport pulisce tutto', async () => {
    var importa = vi.fn(() => Promise.resolve({ importate: 0, errori: 2 }));
    var { result } = renderHook(() => useBackupImport(importa));
    var ok = new File(
      [JSON.stringify({ schemaVersion: 1, anno: '2025/2026', cards: [{ titolo: 'A', tipo: 'nota', testo: 'X' }] })],
      'ok.json',
      { type: 'application/json' }
    );

    await act(async () => {
      result.current.gestisciFileBackup(fakeFileEvent(ok));
      await Promise.resolve();
      await Promise.resolve();
    });
    await act(async () => {
      result.current.confermaImportazione();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.importErr).toMatch(/Importazione non riuscita/);
    expect(result.current.importPreview?.cards).toHaveLength(1);

    act(() => {
      result.current.resetImport();
    });
    expect(result.current.importErr).toBeNull();
    expect(result.current.importPreview).toBeNull();
    expect(result.current.importing).toBe(false);
  });
});
