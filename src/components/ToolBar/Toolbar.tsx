import { PropertiesBar } from "./PropertiesBar/PropertiesBar";
import { usePdfExport } from "../hooks/usePdfExport";
import { Button } from "../ui/Button/Button";
import styles from './Toolbar.module.css';
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { addSlide, updatePresentationName, closePresentation } from "../../store/slices/presentationSlice";
import { startPreview } from "../../store/slices/viewModelSlice";
import { useNavigate } from 'react-router-dom';
import { logout } from '../../services/auth';
import { useAutoSave, type SaveStatus } from '../hooks/useAutoSave';
import { setToast } from '../../store/slices/uiSlice';
import { savePresentationAsync, resetServerState } from "../../store/slices/serverSlice";
import { ExportButton } from '../ui/ExportButton/ExportButton';
import { ImportButton } from '../ui/ImportButton/ImportButton';

const STATUS_TEXT: Record<SaveStatus, string> = {
    idle: 'Сохранено',
    dirty: 'Не сохранено',
    saving: 'Сохранение…',
    saved: 'Сохранено',
    error: 'Ошибка сохранения',
};

function Toolbar() {
    const dispatch = useAppDispatch();
    const presentation = useAppSelector(state => state.presentation);
    const { exportToPdf, isExporting } = usePdfExport();
    const navigate = useNavigate();
    const { status, triggerSave } = useAutoSave(presentation);

    if (!presentation) return null;
    return (
        <header>
            <div className={styles.toolbar}>
                <input
                    type="text"
                    defaultValue={presentation.name}
                    key={presentation.name}
                    className={styles.presentationName}
                    onBlur={event => {
                        const name = event.currentTarget.value.trim();
                        if (!name) {
                            event.currentTarget.value = presentation.name;
                            return;
                        }
                        event.currentTarget.value = name;
                        if (name !== presentation.name) {
                            dispatch(updatePresentationName(name));
                        }
                    }}
                    onKeyDown={event => {
                        if (event.key === "Enter") {
                            event.currentTarget.blur();
                        } else if (event.key === "Escape") {
                            event.currentTarget.value = presentation.name;
                            event.currentTarget.blur();
                        }
                    }}
                />
                <Button
                    text="Добавить слайд"
                    className={styles.toolbarButton}
                    onClick={() => dispatch(addSlide())}
                />
                <Button
                    text={isExporting ? "Экспорт…" : "Экспорт PDF"}
                    className={styles.toolbarButton}
                    onClick={() => {
                        if (isExporting) return;
                        exportToPdf(presentation)
                            .then(() => dispatch(setToast({ message: 'PDF сохранён', type: 'success' })))
                            .catch(error => dispatch(setToast({
                                message: error instanceof Error ? error.message : 'Не удалось экспортировать PDF',
                                type: 'error',
                            })));
                    }}
                />
                <ExportButton presentation={presentation} className={styles.toolbarButton} />
                <ImportButton className={styles.toolbarButton} />
                <Button
                    text="Запуск предпросмотра"
                    className={styles.toolbarButton}
                    onClick={() => {
                        dispatch(startPreview(presentation.slides[0]?.id ?? null));
                        navigate(`/view/${presentation.id}`);
                    }}
                />
                <Button
                    text="← Мои презентации"
                    className={styles.toolbarButton}
                    onClick={() => navigate('/')}
                />
                <Button
                    text="Выйти"
                    className={styles.toolbarButton}
                    onClick={async () => {
                        if (status === 'dirty' || status === 'error') {
                            await dispatch(savePresentationAsync(presentation)).unwrap().catch(() => {});
                        }
                        logout();
                        navigate('/login', { replace: true });
                        dispatch(resetServerState());
                        dispatch(closePresentation());
                    }}

                />
                <span className={`${styles.saveStatus} ${status === 'error' ? styles.saveStatusError : ''}`}>
                    {STATUS_TEXT[status]}
                </span>
                {status === 'error' && (
                    <Button text="Повторить" className={styles.toolbarButton} onClick={triggerSave} />
                )}
            </div>
            <PropertiesBar />
        </header>
    )
}

export {
    Toolbar
}
