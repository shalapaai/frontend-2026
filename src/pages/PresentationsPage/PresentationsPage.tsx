import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getPresentations, deletePresentation, type PresentationSummary } from '../../services/presentation';
import { logout } from '../../services/auth';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { closePresentation } from '../../store/slices/presentationSlice';
import { setToast } from '../../store/slices/uiSlice';
import { Spinner } from '../../components/ui/Spinner/Spinner';
import styles from './PresentationsPage.module.css';

export function PresentationsPage() {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const openedId = useAppSelector(state => state.presentation?.id);
    const [presentations, setPresentations] = useState<PresentationSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        getPresentations()
            .then(setPresentations)
            .catch(e => setError(e instanceof Error ? e.message : 'Не удалось загрузить список'))
            .finally(() => setLoading(false));
    }, [reloadKey]);

    function retry() {
        setLoading(true);
        setError(null);
        setReloadKey(k => k + 1);
    }

    async function handleDelete(id: string, name: string) {
        if (!confirm(`Удалить «${name}»?`)) return;
        setDeletingId(id);
        try {
            await deletePresentation(id);
            setPresentations(prev => prev.filter(p => p.id !== id));
            if (openedId === id) dispatch(closePresentation());
            dispatch(setToast({ message: `«${name}» удалена`, type: 'success' }));
        } catch (e) {
            dispatch(setToast({ message: e instanceof Error ? e.message : 'Не удалось удалить', type: 'error' }));
        } finally {
            setDeletingId(null);
        }
    }

    function handleLogout() {
        logout();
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