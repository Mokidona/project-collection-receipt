export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'API сборника рецептов',
    version: '1.0.0',
    description:
      'REST API для сборника рецептов: авторизация по JWT, CRUD рецептов, поиск по ингредиентам, избранное и администрирование.',
  },
  servers: [{ url: '/', description: 'Текущий сервер' }],
  tags: [
    { name: 'Auth', description: 'Регистрация и вход' },
    { name: 'Recipes', description: 'Рецепты и поиск' },
    { name: 'Favorites', description: 'Избранное' },
    { name: 'Ingredients', description: 'Ингредиенты' },
    { name: 'Admin', description: 'Управление пользователями (только администратор)' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Ingredient: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 3 },
          name: { type: 'string', example: 'молоко' },
          amount: { type: 'string', example: '500 мл' },
        },
      },
      Author: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          name: { type: 'string', example: 'Анна' },
        },
      },
      Recipe: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          title: { type: 'string', example: 'Классические блины' },
          description: { type: 'string' },
          instructions: { type: 'string' },
          cookingTime: { type: 'integer', nullable: true, example: 30 },
          servings: { type: 'integer', nullable: true, example: 4 },
          image: { type: 'string', nullable: true, example: '/uploads/1710000000.jpg' },
          createdAt: { type: 'string', example: '2026-12-13 10:00:00' },
          author: { $ref: '#/components/schemas/Author' },
          isFavorite: { type: 'boolean' },
          ingredients: {
            type: 'array',
            items: { $ref: '#/components/schemas/Ingredient' },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          name: { type: 'string', example: 'Анна' },
          email: { type: 'string', example: 'user@recipe.ru' },
          role: { type: 'string', enum: ['user', 'admin'] },
          createdAt: { type: 'string' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIs...' },
          user: { $ref: '#/components/schemas/User' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'Рецепт не найден' },
          details: {
            type: 'array',
            items: {
              type: 'object',
              properties: { field: { type: 'string' }, message: { type: 'string' } },
            },
          },
        },
      },
    },
  },
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Регистрация пользователя',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Анна' },
                  email: { type: 'string', example: 'anna@mail.ru' },
                  password: { type: 'string', minLength: 6, example: 'secret123' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Пользователь создан',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } },
            },
          },
          400: {
            description: 'Ошибка валидации или email занят',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Вход по email и паролю',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'user@recipe.ru' },
                  password: { type: 'string', example: 'user123' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Токен и пользователь',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } },
          },
          400: { description: 'Ошибка валидации' },
          401: { description: 'Неверный email или пароль' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Текущий пользователь',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Пользователь',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { user: { $ref: '#/components/schemas/User' } },
                },
              },
            },
          },
          401: { description: 'Требуется авторизация' },
        },
      },
    },
    '/api/recipes': {
      get: {
        tags: ['Recipes'],
        summary: 'Список рецептов с поиском',
        description:
          'Параметр ingredients принимает имена ингредиентов через запятую. Возвращаются рецепты, в которых есть ВСЕ указанные ингредиенты (AND).',
        parameters: [
          { in: 'query', name: 'q', schema: { type: 'string' }, description: 'Поиск по названию и описанию' },
          {
            in: 'query',
            name: 'ingredients',
            schema: { type: 'string' },
            description: 'Ингредиенты через запятую',
            example: 'молоко,яйца',
          },
          { in: 'query', name: 'mine', schema: { type: 'string', enum: ['1'] }, description: 'Только мои рецепты' },
          { in: 'query', name: 'maxTime', schema: { type: 'integer', minimum: 1 }, description: 'Максимальное время приготовления, мин' },
          { in: 'query', name: 'minTime', schema: { type: 'integer', minimum: 1 }, description: 'Минимальное время приготовления, мин' },
          { in: 'query', name: 'minServings', schema: { type: 'integer', minimum: 1 }, description: 'Минимальное число порций' },
          { in: 'query', name: 'maxServings', schema: { type: 'integer', minimum: 1 }, description: 'Максимальное число порций' },
          { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1, default: 1 }, description: 'Номер страницы' },
          { in: 'query', name: 'limit', schema: { type: 'integer', minimum: 1, maximum: 48, default: 6 }, description: 'Рецептов на странице' },
          {
            in: 'query',
            name: 'sort',
            schema: { type: 'string', enum: ['newest', 'oldest', 'time_asc', 'time_desc', 'title'], default: 'newest' },
            description: 'Сортировка: новые, старые, время приготовления, название',
          },
        ],
        responses: {
          200: {
            description: 'Список рецептов',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: { type: 'array', items: { $ref: '#/components/schemas/Recipe' } },
                    total: { type: 'integer' },
                    page: { type: 'integer' },
                    limit: { type: 'integer' },
                    pages: { type: 'integer' },
                    sort: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Recipes'],
        summary: 'Создать рецепт',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['title', 'instructions', 'ingredients'],
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  instructions: { type: 'string' },
                  cookingTime: { type: 'integer' },
                  servings: { type: 'integer' },
                  ingredients: {
                    type: 'string',
                    description: 'JSON-массив вида [{"name":"мука","amount":"200 г"}]',
                    example: '[{"name":"мука","amount":"200 г"}]',
                  },
                  image: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Рецепт создан',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { recipe: { $ref: '#/components/schemas/Recipe' } },
                },
              },
            },
          },
          400: { description: 'Ошибка валидации' },
          401: { description: 'Требуется авторизация' },
        },
      },
    },
    '/api/recipes/{id}': {
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
      get: {
        tags: ['Recipes'],
        summary: 'Рецепт по id',
        responses: {
          200: {
            description: 'Рецепт',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { recipe: { $ref: '#/components/schemas/Recipe' } },
                },
              },
            },
          },
          404: { description: 'Рецепт не найден' },
        },
      },
      put: {
        tags: ['Recipes'],
        summary: 'Изменить рецепт (автор или администратор)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  instructions: { type: 'string' },
                  cookingTime: { type: 'integer' },
                  servings: { type: 'integer' },
                  ingredients: { type: 'string' },
                  image: { type: 'string', format: 'binary' },
                  removeImage: { type: 'string', enum: ['1'] },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Рецепт обновлён' },
          400: { description: 'Ошибка валидации' },
          401: { description: 'Требуется авторизация' },
          403: { description: 'Нет прав на изменение' },
          404: { description: 'Рецепт не найден' },
        },
      },
      delete: {
        tags: ['Recipes'],
        summary: 'Удалить рецепт (автор или администратор)',
        security: [{ bearerAuth: [] }],
        responses: {
          204: { description: 'Рецепт удалён' },
          401: { description: 'Требуется авторизация' },
          403: { description: 'Нет прав на удаление' },
          404: { description: 'Рецепт не найден' },
        },
      },
    },
    '/api/ingredients': {
      get: {
        tags: ['Ingredients'],
        summary: 'Список ингредиентов',
        parameters: [{ in: 'query', name: 'q', schema: { type: 'string' }, description: 'Фильтр по началу названия' }],
        responses: {
          200: {
            description: 'Ингредиенты',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: { id: { type: 'integer' }, name: { type: 'string' } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/favorites': {
      get: {
        tags: ['Favorites'],
        summary: 'Избранные рецепты пользователя',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Список избранного' },
          401: { description: 'Требуется авторизация' },
        },
      },
    },
    '/api/favorites/{recipeId}': {
      parameters: [{ in: 'path', name: 'recipeId', required: true, schema: { type: 'integer' } }],
      post: {
        tags: ['Favorites'],
        summary: 'Добавить рецепт в избранное',
        security: [{ bearerAuth: [] }],
        responses: {
          201: { description: 'Добавлено' },
          401: { description: 'Требуется авторизация' },
          404: { description: 'Рецепт не найден' },
        },
      },
      delete: {
        tags: ['Favorites'],
        summary: 'Удалить рецепт из избранного',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Удалено' },
          401: { description: 'Требуется авторизация' },
        },
      },
    },
    '/api/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'Список пользователей',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Пользователи' },
          401: { description: 'Требуется авторизация' },
          403: { description: 'Доступ только для администратора' },
        },
      },
    },
    '/api/admin/users/{id}/role': {
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
      patch: {
        tags: ['Admin'],
        summary: 'Изменить роль пользователя',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['role'],
                properties: { role: { type: 'string', enum: ['user', 'admin'] } },
              },
            },
          },
        },
        responses: {
          200: { description: 'Роль изменена' },
          400: { description: 'Ошибка валидации' },
          403: { description: 'Доступ только для администратора' },
          404: { description: 'Пользователь не найден' },
        },
      },
    },
    '/api/admin/users/{id}': {
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
      delete: {
        tags: ['Admin'],
        summary: 'Удалить пользователя',
        security: [{ bearerAuth: [] }],
        responses: {
          204: { description: 'Пользователь удалён' },
          400: { description: 'Нельзя удалить себя или последнего администратора' },
          403: { description: 'Доступ только для администратора' },
          404: { description: 'Пользователь не найден' },
        },
      },
    },
  },
};
