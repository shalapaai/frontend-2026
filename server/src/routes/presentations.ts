// server/src/routes/presentations.ts
import type { FastifyInstance } from 'fastify';
import { prepare } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export default async function presentationRoutes(app: FastifyInstance): Promise<void> {
  // Проверка токена для всех маршрутов этого файла
  app.addHook('preHandler', authenticate);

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
        // id уже занят (например, другим пользователем)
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
    return prepare(
      'SELECT id, name, thumbnail, created_at, updated_at FROM presentations WHERE user_id = ? ORDER BY updated_at DESC'
    ).all(request.user.id);
  });

  // --- Обновление презентации ---
  app.put('/:id', async (request, reply) => {
    const user = request.user;
    const { id } = request.params as { id: string };
    const body = request.body as { name?: string; data?: string };

    // Проверяем существование и принадлежность
    const existing = prepare(
      'SELECT id, name, data FROM presentations WHERE id = ? AND user_id = ?'
    ).get(id, user.id) as any;

    if (!existing) {
      return reply.status(404).send({ error: 'Presentation not found' });
    }

    // Формируем обновляемые поля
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
