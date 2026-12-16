import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../../services/auth';
import styles from '../AuthForm.module.css';
import { z } from 'zod';
import { RegisterSchema } from '../../schemas/auth';

type Errors = { email?: string; password?: string; passwordConfirm?: string; form?: string };

export function RegisterPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirm, setPasswordConfirm] = useState('');
    const [errors, setErrors] = useState<Errors>({});
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const result = RegisterSchema.safeParse({ email, password, passwordConfirm });
        if (!result.success) {
            const fields = z.flattenError(result.error).fieldErrors;
            setErrors({
                email: fields.email?.[0],
                password: fields.password?.[0],
                passwordConfirm: fields.passwordConfirm?.[0],
            });
            return;
        }
        setErrors({});

        setLoading(true);
        try {
            await register(email, password);
            navigate('/editor', { replace: true });
        } catch (error) {
            setErrors({ form: error instanceof Error ? error.message : 'Ошибка регистрации' });
        } finally {
            setLoading(false);
        }
    }

    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <h1 className={styles.title}>Регистрация</h1>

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

            <label className={styles.field}>
                Повторите пароль
                <input className={styles.input} type="password" value={passwordConfirm}
                       onChange={e => setPasswordConfirm(e.target.value)} />
                {errors.passwordConfirm && <span className={styles.error}>{errors.passwordConfirm}</span>}
            </label>

            {errors.form && <div className={styles.formError}>{errors.form}</div>}

            <button className={styles.submit} type="submit" disabled={loading}>
                {loading ? 'Регистрация…' : 'Зарегистрироваться'}
            </button>
            <p className={styles.footer}>
                Уже есть аккаунт? <Link to="/login">Войти</Link>
            </p>
        </form>
    );
}