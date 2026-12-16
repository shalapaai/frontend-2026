import { useEffect, useRef, useCallback, useState } from 'react';
import { savePresentation } from '../../services/presentation';
import type { Presentation } from '../../types/presentation';

type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

function useAutoSave(presentation: Presentation | null) {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const timerRef = useRef<number | null>(null);
  const prevPresentationRef = useRef<string>('');
  const pendingRef = useRef<Presentation | null>(null);

  useEffect(() => {
    if (!presentation) return;
    const current = JSON.stringify(presentation);
    if (current === prevPresentationRef.current) return;

    prevPresentationRef.current = current;
    setStatus('dirty');

    if (timerRef.current) clearTimeout(timerRef.current);
    pendingRef.current = presentation;

    timerRef.current = window.setTimeout(async () => {
      setStatus('saving');
      try {
        await savePresentation(presentation);
        if (pendingRef.current === presentation) pendingRef.current = null;
        setStatus('saved');
      } catch {
        setStatus('error');
      }
    }, 2000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [presentation]);

  const triggerSave = useCallback(() => {
    if (!presentation) return;
    setStatus('saving');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      try {
        await savePresentation(presentation);
        setStatus('saved');
      } catch {
        setStatus('error');
      }
    }, 500);
  }, [presentation]);

  return { status, triggerSave };
}

export { 
  useAutoSave,
  SaveStatus 
};