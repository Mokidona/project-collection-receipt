import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Имя должно быть не короче 2 символов').max(60, 'Имя слишком длинное'),
  email: z.string().trim().toLowerCase().email('Некорректный email'),
  password: z.string().min(6, 'Пароль должен быть не короче 6 символов').max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Некорректный email'),
  password: z.string().min(1, 'Введите пароль'),
});

const optionalPositiveInt = z
  .number({ invalid_type_error: 'Введите число' })
  .int('Введите целое число')
  .positive('Значение должно быть больше нуля')
  .max(10000)
  .nullable()
  .optional();

const ingredientSchema = z.object({
  name: z.string().trim().min(1, 'Название ингредиента не может быть пустым').max(80),
  amount: z.string().trim().max(80).optional().default(''),
});

export const recipeSchema = z.object({
  title: z.string().trim().min(2, 'Название должно быть не короче 2 символов').max(120, 'Название слишком длинное'),
  description: z.string().trim().max(1000, 'Описание слишком длинное').default(''),
  instructions: z.string().trim().min(10, 'Описание приготовления должно быть не короче 10 символов').max(5000),
  cookingTime: optionalPositiveInt,
  servings: z
    .number({ invalid_type_error: 'Введите число' })
    .int('Введите целое число')
    .positive('Значение должно быть больше нуля')
    .max(100)
    .nullable()
    .optional(),
  ingredients: z.array(ingredientSchema).min(1, 'Добавьте хотя бы один ингредиент'),
});

export function formatIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

function toNumber(value) {
  if (value === undefined || value === null || value === '') return undefined;
  return Number(value);
}

/** FormData sends strings; normalize before validation. */
export function parseRecipeBody(body = {}) {
  let ingredients = body.ingredients;
  if (typeof ingredients === 'string') {
    try {
      ingredients = JSON.parse(ingredients);
    } catch {
      ingredients = [];
    }
  }
  return recipeSchema.safeParse({
    title: body.title,
    description: body.description ?? '',
    instructions: body.instructions,
    cookingTime: toNumber(body.cookingTime),
    servings: toNumber(body.servings),
    ingredients,
  });
}
