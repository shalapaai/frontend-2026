import { useRef, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../../../store/hooks';
import { setToast } from '../../../store/slices/uiSlice';
import { openPresentation } from '../../../store/slices/presentationSlice';
import { validatePresentation } from '../../utils/validate';
import { createPresentationOnServer } from '../../../services/presentation';
import { generateId } from '../../../functions/utils';
import { Button } from '../../ui/Button/Button';

function ImportButton({ className }: { className?: string }) {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        let parsed: unknown;
        try {
            parsed = JSON.parse(await file.text());
        } catch {
            dispatch(setToast({ message: 'Файл не является валидным JSON', type: 'error' }));
            return;
        }

        const validation = validatePresentation(parsed);
        if (!validation.ok) {
            dispatch(setToast({ message: `Невалидная структура:\n${validation.errors.join('\n')}`, type: 'error' }));
            return;
        }

        const presentation = { ...validation.data, id: generateId() };
        try {
            await createPresentationOnServer(presentation);
        } catch (e) {
            dispatch(setToast({ message: e instanceof Error ? e.message : 'Не удалось сохранить импорт', type: 'error' }));
            return;
        }

        dispatch(openPresentation(presentation));
        navigate(`/editor/${presentation.id}`);
        dispatch(setToast({ message: `Загружено: ${presentation.name}`, type: 'success' }));
    };

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                style={{ display: 'none' }}
            />
            <Button text="Загрузить JSON" className={className} onClick={() => fileInputRef.current?.click()} />
        </>
    );
}

export { ImportButton };