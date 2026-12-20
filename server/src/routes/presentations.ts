// server/src/routes/presentations.ts
import type { FastifyInstance } from 'fastify';
import { prepare } from '../db.js';
import { authenticate } from '../middleware/auth.js';
import { createWriteStream } from 'node:fs';
import { mkdir, unlink } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const UPLOAD_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'uploads', 'presentations');

// Разрешённые типы → расширение файла. SVG не берём: в нём может быть JavaScript
const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

export default async function presentationRoutes(app: FastifyInstance): Promise<void> {
  await mkdir(UPLOAD_DIR, { recursive: true });
  app.addHook('preHandler', authenticate);

  app.post('/upload', async (request, reply) => {
    const file = await request.file();
    if (!file) {
      return reply.status(400).send({ error: 'Файл не выбран' });
    }

    const extension = IMAGE_EXTENSIONS[file.mimetype];
    if (!extension) {
      file.file.resume(); 
      return reply.status(400).send({ error: 'Можно загружать только PNG, JPEG, GIF или WebP' });
    }

    const filename = `${randomUUID()}${extension}`;
    const filepath = path.join(UPLOAD_DIR, filename);

    try {
      await pipeline(file.file, createWriteStream(filepath));
    } catch (error) {
      await unlink(filepath).catch(() => {});
      throw error;
    }
    if (file.file.truncated) {
      await unlink(filepath);
      return reply.status(413).send({ error: 'Файл больше 5 МБ' });
    }

    return { url: `/uploads/presentations/${filename}` };
  });


  // --- Создание презентации (id можно передать с клиента) ---
  app.post('/', async (request, reply) => {
    const user = request.user;
    const { id: clientId, name, data } = (request.body ?? {}) as { id?: string; name?: string; data?: string };

    if (!name || !data) {
        return reply.status(400).send({ error: 'Name and data are required' });
    }

    const id = clientId ?? crypto.randomUUID();
    const now = new Date().toISOString();

    try {
        prepare(
            'INSERT INTO presentations (id, user_id, name, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(id, user.id, name, data, now, now);
    } catch {
        return reply.status(409).send({ error: 'Presentation id already exists' });
    }

    return reply.status(201).send({ id, name, data, created_at: now, updated_at: now });
  });

  // --- Одна презентация ---
  app.get('/:id', async (request, reply) => {
    const user = request.user;
    const { id } = request.params as { id: string };

    const presentation = prepare(
      'SELECT * FROM presentations WHERE id = ? AND user_id = ?'
    ).get(id, user.id) as any;

    if (!presentation) {
      return reply.status(404).send({ error: 'Presentation not found' });
    }

    return presentation;
  });

  // --- Список презентаций ---
  app.get('/', async (request) => {
    return prepare(`
      SELECT id, name, thumbnail, created_at, updated_at,
             json_extract(data, '$.slides[0]') AS first_slide,
             json_array_length(data, '$.slides') AS slide_count
      FROM presentations
      WHERE user_id = ?
      ORDER BY updated_at DESC
    `).all(request.user.id);
  });

  // --- Обновление презентации ---
  app.put('/:id', async (request, reply) => {
    const user = request.user;
    const { id } = request.params as { id: string };
    const body = request.body as { name?: string; data?: string };

    const existing = prepare(
      'SELECT id, name, data FROM presentations WHERE id = ? AND user_id = ?'
    ).get(id, user.id) as any;

    if (!existing) {
      return reply.status(404).send({ error: 'Presentation not found' });
    }

    const updates: string[] = [];
    const values: any[] = [];

    if (body.name !== undefined) {
      updates.push('name = ?');
      values.push(body.name);
    }
    if (body.data !== undefined) {
      updates.push('data = ?');
      values.push(body.data);
    }

    if (updates.length === 0) {
      return reply.status(400).send({ error: 'No fields to update' });
    }

    updates.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(id);

    prepare(
      `UPDATE presentations SET ${updates.join(', ')} WHERE id = ?`
    ).run(...values);

    return {
      id,
      name: body.name || existing.name,
      data: body.data || existing.data,
      updated_at: new Date().toISOString(),
    };
  });

  // --- Удаление презентации ---
  app.delete('/:id', async (request, reply) => {
    const user = request.user;
    const { id } = request.params as { id: string };

    const result = prepare(
      'DELETE FROM presentations WHERE id = ? AND user_id = ?'
    ).run(id, user.id);

    if (result.changes === 0) {
      return reply.status(404).send({ error: 'Presentation not found' });
    }

    return reply.status(204).send();
  });
}
