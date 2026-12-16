import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import App from '../../components/App';
import { PreviewOverlay } from '../../components/layout/PreviewOverlay/PreviewOverlay';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openPresentation } from '../../store/slices/presentationSlice';
import { createPresentation } from '../../functions/presentation';
import { getPresentation, savePresentation } from '../../services/presentation';

type EditorPageProps = {
    // true — маршрут /view/:id: показываем слайд-шоу вместо редактора
    preview?: boolean;
};

// Ошибка привязана к id: если id в адресе сменился, старая ошибка не показывается
type LoadError = { id: string; message: string };

export function EditorPage({ preview = false }: EditorPageProps) {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    // Если эта презентация уже открыта, повторно с сервера её не грузим:
    // так при переходе редактор ↔ просмотр не теряются несохранённые изменения
    const isLoaded = useAppSelector(state => !!id && state.presentation?.id === id);
    const [error, setError] = useState<LoadError | null>(null);

    useEffect(() => {
        if (isLoaded) return;
        let cancelled = false;

        async function load() {
            if (!id) {
                // /editor без id: создаём новую презентацию на сервере и переходим на её адрес
                try {
                    const presentation = createPresentation();
                    await savePresentation(presentation);
                    if (!cancelled) navigate(`/editor/${presentation.id}`, { replace: true });
                } catch (e) {
                    if (!cancelled) setError({ id: '', message: e instanceof Error ? e.message : 'Не удалось создать презентацию' });
                }
                return;
            }
            try {
                const presentation = await getPresentation(id);
                if (!cancelled) dispatch(openPresentation(presentation)); // заодно сбрасывает историю undo/redo
            } catch (e) {
                if (!cancelled) setError({ id, message: e instanceof Error ? e.message : 'Не удалось загрузить презентацию' });
            }
        }

        load();
        return () => { cancelled = true; };
    }, [id, isLoaded, dispatch, navigate]);

    if (error && error.id === (id ?? '')) {
        return (
            <div style={{ padding: 40, fontFamily: 'sans-serif' }}>
                <p>{error.message}</p>
                <Link to="/">← К списку презентаций</Link>
            </div>
        );
    }
    if (!isLoaded) {
        return <div style={{ padding: 40, fontFamily: 'sans-serif' }}>Загрузка…</div>;
    }
    return preview ? <PreviewOverlay /> : <App />;
}
