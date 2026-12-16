import { getToken } from './auth';

const SERVER_URL = 'http://localhost:3000';
const MAX_SIZE = 5 * 1024 * 1024; 
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

export async function uploadSlideImage(file: File): Promise<string> {
    if (!ALLOWED_TYPES.includes(file.type)) {
        throw new Error('Можно загружать только PNG, JPEG, GIF или WebP');
    }
    if (file.size > MAX_SIZE) {
        throw new Error('Файл больше 5 МБ');
    }

    const formData = new FormData();
    formData.append('file', file);

    let res: Response;
    try {
        res = await fetch(`${SERVER_URL}/api/presentations/upload`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${getToken()}` },
            body: formData,
        });
    } catch {
        throw new Error('Сервер недоступен. Запущен ли бэкенд?');
    }

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(body.error ?? 'Не удалось загрузить изображение');
    }
    return `${SERVER_URL}${body.url}`;
}