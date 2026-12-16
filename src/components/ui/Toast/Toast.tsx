import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearToast } from '../../../store/slices/uiSlice';
import styles from './Toast.module.css';

const DURATION = { success: 3000, info: 3000, error: 5000 };

function Toast() {
    const dispatch = useAppDispatch();
    const toast = useAppSelector(state => state.ui.toast);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => dispatch(clearToast(toast.id)), DURATION[toast.type]);
        return () => clearTimeout(timer);
    }, [toast, dispatch]);

    if (!toast) return null;

    return (
        <div className={`${styles.toast} ${styles[toast.type]}`} role="status">
            <span className={styles.message}>{toast.message}</span>
            <button
                className={styles.close}
                onClick={() => dispatch(clearToast(toast.id))}
                aria-label="Закрыть"
            >
                ✕
            </button>
        </div>
    );
}

export { Toast };