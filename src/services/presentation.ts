import { z } from 'zod';
import { PresentationSchema, SlideSchema, type Presentation, type Slide } from '../schemas/presentation';
import { getToken } from './auth';

const API_BASE = 'http://localhost:3000/api/presentations';

export type PresentationSummary = {
    id: string;
    name: string;
    thumbnail: string | null;
    created_at: string;
    updated_at: string;
    firstSlide: Slide | null;   // для превью в списке
    slideCount: number;
};

type PresentationRow = Omit<PresentationSummary, 'firstSlide' | 'slideCount'> & {
    first_slide: string | null;
    slide_count: number | null;
};

function parseSlide(json: string | null): Slide | null {
    if (!json) return null;
    try {
        const result = SlideSchema.safeParse(JSON.parse(json));
        return result.success ? result.data : null;
    } catch {
        return null;
    }
}

export class ApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = { Authorization: `Bearer ${getToken()}` };
    if (init.body) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(res.status, body.error ?? `HTTP ${res.status}`);
    }
    return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function getPresentations(): Promise<PresentationSummary[]> {
    const rows = await request<PresentationRow[]>('');
    return rows.map(({ first_slide, slide_count, ...row }) => ({
        ...row,
        firstSlide: parseSlide(first_slide),
        slideCount: slide_count ?? 0,
    }));
}

export async function getPresentation(id: string): Promise<Presentation> {
    const row = await request<{ id: string; name: string; data: string }>(`/${id}`);
    return PresentationSchema.parse({ ...JSON.parse(row.data), id: row.id, name: row.name });
}

function toBody(presentation: Presentation): string {
    const result = PresentationSchema.safeParse(presentation);
    if (!result.success) {
        throw new Error(`Validation failed:\n${z.prettifyError(result.error)}`);
    }
    return JSON.stringify({
        id: presentation.id,
        name: presentation.name,
        data: JSON.stringify(result.data),
    });
}

export async function createPresentationOnServer(presentation: Presentation): Promise<void> {
    await request('', { method: 'POST', body: toBody(presentation) });
}

export async function savePresentation(presentation: Presentation): Promise<void> {
    try {
        await request(`/${presentation.id}`, { method: 'PUT', body: toBody(presentation) });
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            throw new ApiError(404, 'Презентация удалена — изменения не сохранены');
        }
        throw error;
    }
}

export async function deletePresentation(id: string): Promise<void> {
    await request(`/${id}`, { method: 'DELETE' });
}