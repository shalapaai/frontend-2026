import { useEffect, useRef, useCallback, useState } from 'react';
import { savePresentationAsync } from '../../store/slices/serverSlice';
import type { Presentation } from '../../types/presentation';
import { useAppDispatch } from '../../store/hooks';
import { setToast } from '../../store/slices/uiSlice';

type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

function useAutoSave(presentation: Presentation | null) {
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState<SaveStatus>('idle');
  const timerRef = useRef<number | null>(null);
  const prevPresentationRef = useRef<string>('');
  const pendingRef = useRef<Presentation | null>(null);
  const openedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!presentation) return;
    const current = JSON.stringify(presentation);
    if (current === prevPresentationRef.current) return;

    if (presentation.id !== openedIdRef.current) {
      openedIdRef.current = presentation.id;
      prevPresentationRef.current = current;
      return;
    }

    prevPresentationRef.current = current;
    setStatus('dirty');

    if (timerRef.current) clearTimeout(timerRef.current);
    pendingRef.current = presentation;

    timerRef.current = window.setTimeout(async () => {
      setStatus('saving');
      try {
        await dispatch(savePresentationAsync(presentation)).unwrap();
        if (pendingRef.current === presentation) pendingRef.current = null;
        setStatus('saved');
      } catch {
        setStatus('error');
        dispatch(setToast({ message: 'Не удалось сохранить изменения. Нажмите «Повторить».', type: 'error' }));
      }
    }, 2000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [presentation, dispatch]);

  const triggerSave = useCallback(() => {
    if (!presentation) return;
    setStatus('saving');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      try {
        await dispatch(savePresentationAsync(presentation)).unwrap();
        pendingRef.current = null;
        setStatus('saved');
        dispatch(setToast({ message: 'Изменения сохранены', type: 'success' }));
      } catch {
        setStatus('error');
        dispatch(setToast({ message: 'Снова не удалось сохранить. Проверьте, запущен ли сервер.', type: 'error' }));
      }
    }, 500);
  }, [presentation, dispatch]);

  return { status, triggerSave };
}

export {
  useAutoSave,
  SaveStatus
};