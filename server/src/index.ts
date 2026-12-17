// server/src/index.ts
import Fastify from 'fastify';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import staticPlugin from '@fastify/static';
import multipart from '@fastify/multipart';
import authRoutes from './routes/auth.js';
import presentationRoutes from './routes/presentations.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = Fastify({ logger: true }); // logger: true — логирование запросов

// --- Регистрация плагинов (middleware) ---

// CORS — разрешает запросы с фронтенда (localhost:5173)
await app.register(cors, { 
origin: true,
methods: ['GET', 'PUT', 'HEAD', 'POST', 'DELETE', 'OPTIONS']
});

await app.register(helmet, { crossOriginResourcePolicy: { policy: 'cross-origin' } });
await app.register(multipart, { limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

// Статические файлы — раздача uploads
await app.register(staticPlugin, {
  root: path.join(__dirname, '..', 'uploads'),
  prefix: '/uploads/',
});

// --- Регистрация маршрутов ---

app.register(authRoutes, { prefix: '/api/auth' });
app.register(presentationRoutes, { prefix: '/api/presentations' });

// --- Запуск сервера ---

const PORT = Number(process.env.PORT || 3000);
await app.listen({ port: PORT, host: '0.0.0.0' });
console.log(`Server running on http://localhost:${PORT}`);
