// src/services/auth.ts
const API_BASE = 'http://localhost:3000/api';

interface AuthResponse {
  token: string;
  user: { id: string; email: string };
}

const ERROR_MESSAGES: Record<number, string> = {
  401: 'Неверный email или пароль',
  409: 'Этот email уже зарегистрирован',
};

async function authRequest(path: 'login' | 'register', email: string, password: string): Promise<AuthResponse> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new Error('Сервер недоступен. Запущен ли бэкенд?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(ERROR_MESSAGES[res.status] ?? data.error ?? 'Ошибка сервера');
  }
  localStorage.setItem('token', data.token); 
  return data;
}

function register(email: string, password: string) {
  return authRequest('register', email, password);
}

function login(email: string, password: string) {
  return authRequest('login', email, password);
}


function logout(): void {
  localStorage.removeItem('token');
}

function getToken(): string | null {
  return localStorage.getItem('token');
}

function isAuthenticated(): boolean {
  return getToken() !== null;
}

export { register, login, logout, getToken, isAuthenticated };