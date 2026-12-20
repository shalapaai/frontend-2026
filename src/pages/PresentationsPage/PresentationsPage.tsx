import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { logout } from '../../services/auth';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setToast } from '../../store/slices/uiSlice';
import { fetchPresentations, removePresentationAsync, resetServerState } from '../../store/slices/serverSlice';
import { closePresentation } from '../../store/slices/presentationSlice';
import { errorMessage } from '../../components/utils/errorMessage';
import { Spinner } from '../../components/ui/Spinner/Spinner';
import { SlideThumbnail } from '../../components/slides/SlideThumbnail/SlideThumbnail';
import styles from './PresentationsPage.module.css';

export function PresentationsPage() {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const presentations = useAppSelector(state => state.server.presentations);
    const listStatus = useAppSelector(state => state.server.listStatus);
    const error = useAppSelector(state => state.server.listError);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const loading = (listStatus === 'idle' || listStatus === 'loading') && presentations.length === 0;

    useEffect(() => {
        dispatch(fetchPresentations());
    }, [dispatch]);

    function retry() {
        dispatch(fetchPresentations());
    }

    async function handleDelete(id: string, name: string) {
        if (!confirm(`Удалить «${name}»?`)) return;
        setDeletingId(id);
        try {
            await dispatch(removePresentationAsync(id)).unwrap();
            dispatch(setToast({ message: `«${name}» удалена`, type: 'success' }));
        } catch (e) {
            dispatch(setToast({ message: errorMessage(e, 'Не удалось удалить'), type: 'error' }));
        } finally {
            setDeletingId(null);
        }
    }

    function handleLogout() {
        logout();
        dispatch(resetServerState());
        dispatch(closePresentation());
        navigate('/login', { replace: true });
    }

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <h1>Мои презентации</h1>
                <Link to="/editor" className={styles.create}>+ Создать новую</Link>
                <button onClick={handleLogout}>Выйти</button>
            </header>

            {loading && <Spinner text="Загрузка списка…" />}
            {error && (
                <div className={styles.error}>
                    <p>{error}</p>
                    <button onClick={retry}>Повторить</button>
                </div>
            )}
            {!loading && !error && presentations.length === 0 && (
                <p>Презентаций пока нет — создайте первую.</p>
            )}

            <ul className={styles.list}>
                {presentations.map(p => (
                    <li key={p.id} className={styles.item}>
                        <Link to={`/editor/${p.id}`} className={styles.preview} aria-label={`Открыть «${p.name}»`}>
                            <SlideThumbnail slide={p.firstSlide} />
                            {p.slideCount > 1 && <span className={styles.slideCount}>+{p.slideCount - 1}</span>}
                        </Link>
                        <Link to={`/editor/${p.id}`} className={styles.name}>{p.name}</Link>
                        <span className={styles.date}>
                            {new Date(p.updated_at).toLocaleString('ru-RU')}
                        </span>
                        <Link to={`/view/${p.id}`}>Просмотр</Link>
                        <button onClick={() => handleDelete(p.id, p.name)} disabled={deletingId === p.id}>
                            {deletingId === p.id ? 'Удаление…' : 'Удалить'}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}