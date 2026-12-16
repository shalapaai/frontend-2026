import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getPresentations, deletePresentation, type PresentationSummary } from '../../services/presentation';
import { logout } from '../../services/auth';
import styles from './PresentationsPage.module.css';

export function PresentationsPage() {
    const navigate = useNavigate();
    const [presentations, setPresentations] = useState<PresentationSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        getPresentations()
            .then(setPresentations)
            .catch(e => setError(e instanceof Error ? e.message : 'Не удалось загрузить список'))
            .finally(() => setLoading(false));
    }, []);

    async function handleDelete(id: string, name: string) {
        if (!confirm(`Удалить «${name}»?`)) return;
        try {
            await deletePresentation(id);
            setPresentations(prev => prev.filter(p => p.id !== id));
        } catch (e) {
            alert(e instanceof Error ? e.message : 'Не удалось удалить');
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

            {loading && <p>Загрузка…</p>}
            {error && <p className={styles.error}>{error}</p>}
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
                        <button onClick={() => handleDelete(p.id, p.name)}>Удалить</button>
                    </li>
                ))}
            </ul>
        </div>
    );
}