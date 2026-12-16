// server/src/middleware/auth.ts
import type { FastifyReply, FastifyRequest } from 'fastify';
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

export type AuthUser = { id: string; email: string };

// Добавляем поле user в стандартный тип FastifyRequest
declare module 'fastify' {
  interface FastifyRequest {
    user: AuthUser;
  }
}

// preHandler-хук: проверяет JWT до выполнения обработчика маршрута
export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization;

  // Проверяем наличие заголовка Authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Unauthorized: No token provided' });
  }

  // Извлекаем токен (убираем префикс 'Bearer ')
  const token = authHeader.slice(7);

  try {
    // Проверяем подпись и срок действия токена
    request.user = jwt.verify(token, SECRET) as AuthUser;
  } catch {
    return reply.status(401).send({ error: 'Unauthorized: Invalid token' });
  }
}
