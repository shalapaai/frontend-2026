import { z } from 'zod';
import { PresentationSchema, type Presentation } from '../schemas/presentation';
import { getToken } from './auth';

const API_BASE = 'http://localhost:3000/api/presentations';

export type PresentationSummary = {
    id: string;
    name: string;
    thumbnail: string | null;
    created_at: string;
    updated_at: string;
};

export class ApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = { Authorization: `Bearer ${getToken()}` };
    // Content-Type только при наличии тела: иначе Fastify отвечает 400 на DELETE/GET
    if (init.body) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(res.status, body.error ?? `HTTP ${res.status}`);
    }
    return (res.status === 204 ? undefined : await res.json()) as T;
}

// Список: только имя и даты, без слайдов (так отвечает сервер)
export function getPresentations(): Promise<PresentationSummary[]> {
    return request('');
}

// Одна презентация: data → JSON.parse → проверка схемой
export async function getPresentation(id: string): Promise<Presentation> {
    const row = await request<{ id: string; name: string; data: string }>(`/${id}`);
    return PresentationSchema.parse({ ...JSON.parse(row.data), id: row.id, name: row.name });
}

// Сохранение: проверка схемой → PUT; если на сервере ещё нет → POST
export async function savePresentation(presentation: Presentation): Promise<void> {
    const result = PresentationSchema.safeParse(presentation);
    if (!result.success) {
        throw new Error(`Validation failed:\n${z.prettifyError(result.error)}`);
    }

    const body = JSON.stringify({
        id: presentation.id,
        name: presentation.name,
        data: JSON.stringify(result.data),
    });

    try {
        await request(`/${presentation.id}`, { method: 'PUT', body });
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            await request('', { method: 'POST', body });
        } else {
            throw error;
        }
    }
}

export async function deletePresentation(id: string): Promise<void> {
    await request(`/${id}`, { method: 'DELETE' });
}