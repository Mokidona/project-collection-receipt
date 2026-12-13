# Сборник рецептов

Веб-приложение для хранения рецептов: поиск по названию и по ингредиентам, избранное, роли пользователей и администратора.

![Список рецептов](docs/screenshots/02-recipes.png)

[Демо-видео](docs/demo.mp4) — 27 секунд: вход, сортировка, поиск по ингредиентам, пагинация, карточка и форма.

## Возможности

- Регистрация и вход по email и паролю (JWT, пароли хранятся как bcrypt-хэш).
- CRUD рецептов: список, карточка, создание, редактирование, удаление.
- Поиск по названию и описанию, поиск по ингредиентам (рецепт должен содержать **все** указанные ингредиенты).
- Фильтры по времени приготовления (до 15/30/60 мин, 60 мин и больше) и числу порций (1–2, 3–4, 5 и больше).
- Сортировка: новые, старые, время приготовления, название.
- Пагинация: 6, 12 или 24 рецепта на странице.
- Загрузка фото рецепта (до 5 МБ); у демо-рецептов есть фотографии.
- Избранное для каждого пользователя.
- Роли: пользователь и администратор; права проверяются на сервере.
- Валидация на сервере (zod) и в браузере, сообщения об ошибках, корректные коды ответов.
- Адаптивная вёрстка, Swagger-документация API.

## Стек

| Слой | Технологии |
| --- | --- |
| Backend | Node.js 24, Express 4, `node:sqlite`, JWT (`jsonwebtoken`), bcrypt (`bcryptjs`), `zod`, `multer`, `swagger-ui-express` |
| База данных | SQLite (файл `server/data/recipes.db`, создаётся автоматически) |
| Frontend | React 18, React Router 6, Vite 5, обычный CSS |
| Документация API | OpenAPI 3 + Swagger UI на `/api-docs` |

## Запуск

Требуется **Node.js 24+** (используется встроенный модуль `node:sqlite`).

```bash
# 1. Установить зависимости (npm workspaces: server + client)
npm install

# 2. Запустить API и клиент одновременно
npm run dev
```

- Приложение: http://localhost:5173
- API: http://localhost:3000
- Swagger UI: http://localhost:3000/api-docs

При первом запуске база создаётся и заполняется демо-данными (6 рецептов, 2 пользователя).

### Демо-аккаунты

| Email | Пароль |
| --- | --- |
| `user@recipe.ru` | `user123` |

### Отдельные команды

```bash
npm run dev:server   # только API (node --watch)
npm run dev:client   # только Vite
npm run build        # сборка клиента в client/dist
npm start            # API без watch
npm run seed         # заполнить пустую базу демо-данными
```

### Переменные окружения

Скопируйте `server/.env.example` в `server/.env` при необходимости:

- `PORT` — порт API (по умолчанию 3000);
- `JWT_SECRET` — секрет подписи токенов (замените в production);
- `DB_PATH` — путь к файлу базы данных.

## Структура проекта

```
├── client/                 # React SPA (Vite)
│   └── src/
│       ├── pages/          # Вход, список, карточка, форма, избранное
│       ├── components/     # Карточка рецепта, защита маршрутов
│       ├── api.js          # fetch-обёртка с JWT
│       └── auth.jsx        # контекст авторизации
├── server/                 # Express API
│   └── src/
│       ├── routes/         # auth, recipes, ingredients, favorites, admin
│       ├── db.js           # схема SQLite
│       ├── auth.js         # JWT и проверка ролей
│       ├── validation.js   # zod-схемы
│       ├── openapi.js      # спецификация Swagger
│       └── seed.js         # демо-данные
├── server/seed-images/     # фотографии демо-рецептов
├── docs/
│   ├── screenshots/        # скриншоты для README
│   ├── demo.mp4            # демо-видео
│   └── photo-credits.md    # источники и лицензии фотографий
└── package.json            # npm workspaces и скрипты
```

## ER-диаграмма

```mermaid
erDiagram
    USERS ||--o{ RECIPES : "автор"
    USERS ||--o{ FAVORITES : "добавляет"
    RECIPES ||--o{ FAVORITES : "попадает в избранное"
    RECIPES ||--o{ RECIPE_INGREDIENTS : "содержит"
    INGREDIENTS ||--o{ RECIPE_INGREDIENTS : "входит в"

    USERS {
        INTEGER id PK
        TEXT name
        TEXT email UK
        TEXT password_hash
        TEXT role "user | admin"
        TEXT created_at
    }
    RECIPES {
        INTEGER id PK
        TEXT title
        TEXT description
        TEXT instructions
        INTEGER cooking_time
        INTEGER servings
        TEXT image
        INTEGER author_id FK
        TEXT created_at
    }
    INGREDIENTS {
        INTEGER id PK
        TEXT name UK
    }
    RECIPE_INGREDIENTS {
        INTEGER recipe_id PK, FK
        INTEGER ingredient_id PK, FK
        TEXT amount
    }
    FAVORITES {
        INTEGER user_id PK, FK
        INTEGER recipe_id PK, FK
        TEXT created_at
    }
```

Связи и правила:

- `recipes.author_id → users.id` — каждый рецепт имеет автора; при удалении пользователя его рецепты удаляются (`ON DELETE CASCADE`).
- `recipe_ingredients` — связь многие-ко-многим между рецептами и ингредиентами, хранит количество; удаление рецепта удаляет его строки.
- `favorites` — связь многие-ко-многим между пользователями и рецептами (составной первичный ключ, дубли невозможны).
- Включены внешние ключи (`PRAGMA foreign_keys = ON`) и каскадное удаление.

## API

Полная интерактивная документация — Swagger UI: http://localhost:3000/api-docs

| Метод | Путь | Доступ | Описание |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | все | Регистрация, возвращает JWT |
| POST | `/api/auth/login` | все | Вход, возвращает JWT |
| GET | `/api/auth/me` | авторизован | Текущий пользователь |
| GET | `/api/recipes` | все | Список; параметры `q`, `ingredients=a,b`, `mine=1`, `maxTime`, `minTime`, `minServings`, `maxServings`, `page`, `limit`, `sort` |
| GET | `/api/recipes/:id` | все | Карточка рецепта |
| POST | `/api/recipes` | авторизован | Создать рецепт (multipart, фото) |
| PUT | `/api/recipes/:id` | автор или админ | Изменить рецепт |
| DELETE | `/api/recipes/:id` | автор или админ | Удалить рецепт |
| GET | `/api/ingredients` | все | Список ингредиентов |
| GET | `/api/favorites` | авторизован | Избранное пользователя |
| POST | `/api/favorites/:recipeId` | авторизован | Добавить в избранное |
| DELETE | `/api/favorites/:recipeId` | авторизован | Убрать из избранного |
| GET | `/api/admin/users` | админ | Список пользователей |
| PATCH | `/api/admin/users/:id/role` | админ | Сменить роль |
| DELETE | `/api/admin/users/:id` | админ | Удалить пользователя |

Авторизация: заголовок `Authorization: Bearer <token>`.

Параметр `sort` принимает значения `newest`, `oldest`, `time_asc`, `time_desc`, `title`.

Пример поиска рецептов, где есть и молоко, и яйца:

```bash
curl "http://localhost:3000/api/recipes?ingredients=молоко,яйца"
```

Пример второй страницы с сортировкой по времени приготовления:

```bash
curl "http://localhost:3000/api/recipes?page=2&limit=6&sort=time_asc"
```

### Коды ответов

| Код | Когда |
| --- | --- |
| 200 | Успешный запрос |
| 201 | Создан рецепт, пользователь или запись в избранном |
| 204 | Рецепт или пользователь удалён |
| 400 | Ошибка валидации, дубликат email, некорректный файл |
| 401 | Нет токена, токен недействителен, неверный пароль |
| 403 | Нет прав (чужой рецепт, не администратор) |
| 404 | Рецепт, пользователь или маршрут не найден |

## Страницы

| Страница | Маршрут |
| --- | --- |
| Вход и регистрация | `/login` |
| Список рецептов с поиском | `/` |
| Карточка рецепта | `/recipes/:id` |
| Добавление рецепта | `/recipes/new` |
| Редактирование рецепта | `/recipes/:id/edit` |
| Избранное | `/favorites` |

## Демо-видео

[Смотреть демо (MP4, 1,5 МБ)](docs/demo.mp4)

## Скриншоты

| Вход | Список рецептов |
| --- | --- |
| ![Вход](docs/screenshots/01-login.png) | ![Список](docs/screenshots/02-recipes.png) |

| Поиск по ингредиентам | Карточка рецепта |
| --- | --- |
| ![Поиск](docs/screenshots/03-search.png) | ![Рецепт](docs/screenshots/04-recipe.png) |

| Форма добавления | Пагинация и сортировка |
| --- | --- |
| ![Форма](docs/screenshots/05-form.png) | ![Пагинация](docs/screenshots/07-pagination.png) |

| Мобильная версия |
| --- |
| ![Мобильная версия](docs/screenshots/06-mobile.png) |

Фотографии демо-рецептов взяты из Wikimedia Commons. Источники, авторы и лицензии: [docs/photo-credits.md](docs/photo-credits.md).

## Публикация на GitHub

```bash
git init
git add .
git commit -m "Сборник рецептов: API, клиент, документация"
git branch -M main
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

`server/data/` и `server/uploads/` не попадают в репозиторий (см. `.gitignore`); база с демо-данными создаётся при первом запуске.
