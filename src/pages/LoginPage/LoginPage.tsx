import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import { login } from '../../services/auth';
import styles from '../AuthForm.module.css';
import { z } from 'zod';
import { LoginSchema } from '../../schemas/auth';


type Errors = { email?: string; password?: string; form?: string };

export function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<Errors>({});
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const result = LoginSchema.safeParse({ email, password });
        if (!result.success) {
            const fields = z.flattenError(result.error).fieldErrors;
            setErrors({ email: fields.email?.[0], password: fields.password?.[0] });
            return;
        }
        setErrors({});
        setLoading(true);
        try {
            await login(email, password);
            const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/';
            navigate(from, { replace: true });
        } catch (error) {
            setErrors({ form: error instanceof Error ? error.message : 'Ошибка входа' });
        } finally {
            setLoading(false);
        }
    }

    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <h1 className={styles.title}>Вход</h1>

            <label className={styles.field}>
                Email
                <input className={styles.input} type="email" value={email}
                       onChange={e => setEmail(e.target.value)} />
                {errors.email && <span className={styles.error}>{errors.email}</span>}
            </label>

            <label className={styles.field}>
                Пароль
                <input className={styles.input} type="password" value={password}
                       onChange={e => setPassword(e.target.value)} />
                {errors.password && <span className={styles.error}>{errors.password}</span>}
            </label>

            {errors.form && <div className={styles.formError}>{errors.form}</div>}

            <button className={styles.submit} type="submit" disabled={loading}>
                {loading ? 'Вход…' : 'Войти'}
            </button>
            <p className={styles.footer}>
                Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
            </p>
        </form>
    );
}