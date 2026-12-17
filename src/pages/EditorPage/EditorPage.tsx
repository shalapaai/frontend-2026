import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import App from '../../components/App';
import { PreviewOverlay } from '../../components/layout/PreviewOverlay/PreviewOverlay';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openPresentation } from '../../store/slices/presentationSlice';
import { createPresentation } from '../../functions/presentation';
import { ApiError, createPresentationOnServer, getPresentation } from '../../services/presentation';
import { Spinner } from '../../components/ui/Spinner/Spinner';

type EditorPageProps = {
    preview?: boolean;
};

type LoadError = { id: string; message: string };

export function EditorPage({ preview = false }: EditorPageProps) {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const isLoaded = useAppSelector(state => !!id && state.presentation?.id === id);
    const [error, setError] = useState<LoadError | null>(null);
    const [attempt, setAttempt] = useState(0);


    useEffect(() => {
        if (isLoaded) return;
        let cancelled = false;

        async function load() {
            if (!id) {
                try {
                    const presentation = createPresentation();
                    await createPresentationOnServer(presentation);
                    if (!cancelled) navigate(`/editor/${presentation.id}`, { replace: true });
                } catch (e) {
                    if (!cancelled) setError({ id: '', message: e instanceof Error ? e.message : 'Не удалось создать презентацию' });
                }
                return;
            }
            try {
                const presentation = await getPresentation(id);
                if (!cancelled) dispatch(openPresentation(presentation)); 
            } catch (e) {
                if (cancelled) return;
                const message = e instanceof ApiError && e.status === 404
                    ? 'Презентация не найдена — возможно, она удалена'
                    : e instanceof Error ? e.message : 'Не удалось загрузить презентацию';
                setError({ id, message });
            }
        }

        load();
        return () => { cancelled = true; };
    }, [id, isLoaded, attempt, dispatch, navigate]);

    if (error && error.id === (id ?? '')) {
        return (
            <div style={{ padding: 40, fontFamily: 'sans-serif' }}>
                <p>{error.message}</p>
                <button onClick={() => { setError(null); setAttempt(a => a + 1); }}>Повторить</button>
                {' '}
                <Link to="/">← К списку презентаций</Link>
            </div>
        );
    }
    if (!isLoaded) {
        return <Spinner text={id ? 'Загрузка презентации…' : 'Создание презентации…'} />;
    }
    return preview ? <PreviewOverlay /> : <App />;
}
