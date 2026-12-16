import styles from './Spinner.module.css';

function Spinner({ text = 'Загрузка…' }: { text?: string }) {
    return (
        <div className={styles.wrapper} role="status">
            <div className={styles.spinner} />
            <span>{text}</span>
        </div>
    );
}

export { Spinner };