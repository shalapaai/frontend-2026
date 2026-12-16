import { z } from 'zod';

export const LoginSchema = z.object({
    email: z.email('Некорректный email'),
    password: z.string().min(6, 'Пароль должен содержать минимум 6 символов'),
});

export const RegisterSchema = LoginSchema.extend({
    passwordConfirm: z.string(),
}).refine(data => data.password === data.passwordConfirm, {
    message: 'Пароли не совпадают',
    path: ['passwordConfirm'],
});

export type LoginInput = z.infer<typeof LoginSchema>;
export type RegisterInput = z.infer<typeof RegisterSchema>;