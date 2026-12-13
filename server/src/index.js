import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import multer from 'multer';
import { openapi } from './openapi.js';
import { authRouter } from './routes/auth.js';
import { recipesRouter } from './routes/recipes.js';
import { ingredientsRouter } from './routes/ingredients.js';
import { favoritesRouter } from './routes/favorites.js';
import { adminRouter } from './routes/admin.js';
import { uploadDir } from './upload.js';
import { seedImagesDir } from './paths.js';
import { seedIfEmpty } from './seed.js';

seedIfEmpty();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(uploadDir));
app.use('/images', express.static(seedImagesDir));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
app.use('/api/recipes', recipesRouter);
app.use('/api/ingredients', ingredientsRouter);
app.use('/api/favorites', favoritesRouter);
app.use('/api/admin', adminRouter);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'Рецепты API' }));

app.use((req, res) => {
  res.status(404).json({ error: 'Не найдено' });
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    const message =
      error.code === 'LIMIT_FILE_SIZE' ? 'Файл больше 5 МБ' : `Ошибка загрузки файла: ${error.message}`;
    return res.status(400).json({ error: message });
  }
  if (error.status) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(error);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.listen(PORT, () => {
  console.log(`API:      http://localhost:${PORT}`);
  console.log(`Swagger:  http://localhost:${PORT}/api-docs`);
});
