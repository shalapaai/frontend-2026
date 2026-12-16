import { z } from 'zod';

const ColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Цвет должен быть в формате #RRGGBB');

// --- Фон ---
export const BackgroundSchema = z.discriminatedUnion('type', [
    z.object({ type: z.literal('color'), color: ColorSchema }),
    z.object({ type: z.literal('image'), src: z.string() }),
    z.object({
        type: z.literal('gradient'),
        colors: z.array(ColorSchema).min(2),
        angle: z.number().min(0).max(360),
        gradientType: z.enum(['linear', 'radial']).optional(),
    }),
]);

// --- Объекты ---
const BaseObjectSchema = z.object({
    id: z.string(),
    x: z.number(),
    y: z.number(),
    width: z.number().positive(),
    height: z.number().positive(),
});

export const TextObjectSchema = BaseObjectSchema.extend({
    type: z.literal('text'),
    text: z.string(),
    fontFamily: z.string().min(1),
    fontSize: z.number().positive(),
    fontColor: ColorSchema,
});

export const ImageObjectSchema = BaseObjectSchema.extend({
    type: z.literal('image'),
    src: z.string(),
});

export const SlideObjectSchema = z.discriminatedUnion('type', [TextObjectSchema, ImageObjectSchema]);

// --- Слайд и презентация ---
export const SlideSchema = z.object({
    id: z.string(),
    background: BackgroundSchema,
    objects: z.array(SlideObjectSchema),
    width: z.number().positive(),
    height: z.number().positive(),
});

export const PresentationSchema = z.object({
    id: z.string(),
    name: z.string().min(1).max(200),
    slides: z.array(SlideSchema),
});

// --- Типы выводятся из схем ---
export type Background = z.infer<typeof BackgroundSchema>;
export type TextObject = z.infer<typeof TextObjectSchema>;
export type ImageObject = z.infer<typeof ImageObjectSchema>;
export type SlideObject = z.infer<typeof SlideObjectSchema>;
export type Slide = z.infer<typeof SlideSchema>;
export type Presentation = z.infer<typeof PresentationSchema>;