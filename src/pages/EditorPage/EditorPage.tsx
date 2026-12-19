import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import App from '../../components/App';
import { PreviewOverlay } from '../../components/layout/PreviewOverlay/PreviewOverlay';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { Spinner } from '../../components/ui/Spinner/Spinner';
import { fetchPresentation, createPresentationAsync } from '../../store/slices/serverSlice';
import { errorMessage } from '../../components/utils/errorMessage';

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

        if (!id) {
            const request = dispatch(createPresentationAsync());
            request.unwrap()
                .then(newId => { if (!cancelled) navigate(`/editor/${newId}`, { replace: true }); })
                .catch(e => { if (!cancelled) setError({ id: '', message: errorMessage(e, 'Не удалось создать презентацию') }); });
            return () => { cancelled = true; request.abort(); };
        }

        const request = dispatch(fetchPresentation(id));
        request.unwrap()
            .catch(e => { if (!cancelled) setError({ id, message: errorMessage(e, 'Не удалось загрузить презентацию') }); });
        return () => { cancelled = true; request.abort(); };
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
