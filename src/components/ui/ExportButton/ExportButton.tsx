import { useAppDispatch } from '../../../store/hooks';
import { setToast } from '../../../store/slices/uiSlice';
import { validatePresentation } from '../../utils/validate';
import type { Presentation } from '../../../types/presentation';
import { Button } from '../../ui/Button/Button';

type ExportButtonProps = {
    presentation: Presentation;
    className?: string;
};

function ExportButton({ presentation, className }: ExportButtonProps) {
    const dispatch = useAppDispatch();

    const handleExport = () => {
        const validation = validatePresentation(presentation);
        if (!validation.ok) {
            dispatch(setToast({ message: `Экспорт невозможен:\n${validation.errors.join('\n')}`, type: 'error' }));
            return;
        }

        try {
            const json = JSON.stringify(validation.data, null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = url;
            link.download = `${presentation.name || 'presentation'}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            dispatch(setToast({ message: 'Презентация сохранена в файл', type: 'success' }));
        } catch {
            dispatch(setToast({ message: 'Ошибка при сохранении файла', type: 'error' }));
        }
    };

    return <Button text="Скачать JSON" className={className} onClick={handleExport} />;
}

export { ExportButton };