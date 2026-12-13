import { Router } from 'express';
import { db, transaction } from '../db.js';
import { authOptional, authRequired } from '../auth.js';
import { formatIssues, parseRecipeBody } from '../validation.js';
import { removeUpload, upload } from '../upload.js';

export const recipesRouter = Router();

const recipeSelect = `
  SELECT r.*, u.name AS author_name,
    EXISTS(SELECT 1 FROM favorites f WHERE f.recipe_id = r.id AND f.user_id = ?) AS is_favorite
  FROM recipes r
  JOIN users u ON u.id = r.author_id
`;

function ingredientsOf(recipeId) {
  return db
    .prepare(
      `SELECT i.id, i.name, ri.amount
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.id = ri.ingredient_id
       WHERE ri.recipe_id = ?
       ORDER BY i.name`,
    )
    .all(recipeId);
}

function serialize(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    instructions: row.instructions,
    cookingTime: row.cooking_time,
    servings: row.servings,
    image: row.image,
    createdAt: row.created_at,
    author: { id: row.author_id, name: row.author_name },
    isFavorite: Boolean(row.is_favorite),
    ingredients: ingredientsOf(row.id),
  };
}

function findRecipe(id, userId = 0) {
  const row = db.prepare(`${recipeSelect} WHERE r.id = ?`).get(userId, id);
  return row ? serialize(row) : null;
}

function ingredientIdFor(name) {
  const normalized = name.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM ingredients WHERE name = ?').get(normalized);
  if (existing) return existing.id;
  const info = db.prepare('INSERT INTO ingredients (name) VALUES (?)').run(normalized);
  return Number(info.lastInsertRowid);
}

function saveIngredients(recipeId, ingredients) {
  db.prepare('DELETE FROM recipe_ingredients WHERE recipe_id = ?').run(recipeId);
  const insert = db.prepare(
    'INSERT OR IGNORE INTO recipe_ingredients (recipe_id, ingredient_id, amount) VALUES (?, ?, ?)',
  );
  for (const ingredient of ingredients) {
    insert.run(recipeId, ingredientIdFor(ingredient.name), ingredient.amount || '');
  }
}

const SORTS = {
  newest: 'r.created_at DESC, r.id DESC',
  oldest: 'r.created_at ASC, r.id ASC',
  time_asc: '(r.cooking_time IS NULL) ASC, r.cooking_time ASC, r.title ASC',
  time_desc: '(r.cooking_time IS NULL) ASC, r.cooking_time DESC, r.title ASC',
  title: 'r.title COLLATE NOCASE ASC',
};

// GET /api/recipes?q=&ingredients=молоко,яйца&mine=1&page=1&limit=6&sort=newest
recipesRouter.get('/', authOptional, (req, res) => {
  const userId = req.user?.id ?? 0;
  const q = String(req.query.q || '').trim();
  const names = String(req.query.ingredients || '')
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);

  const whereParams = [];
  let where = '1 = 1';

  if (q) {
    where += ' AND (r.title LIKE ? OR r.description LIKE ?)';
    whereParams.push(`%${q}%`, `%${q}%`);
  }

  if (names.length) {
    const placeholders = names.map(() => '?').join(', ');
    where += ` AND (
      SELECT COUNT(DISTINCT ri.ingredient_id)
      FROM recipe_ingredients ri
      JOIN ingredients i ON i.id = ri.ingredient_id
      WHERE ri.recipe_id = r.id AND i.name IN (${placeholders})
    ) = ?`;
    whereParams.push(...names, names.length);
  }

  const timeMax = Number.parseInt(req.query.maxTime, 10);
  const timeMin = Number.parseInt(req.query.minTime, 10);
  if (Number.isFinite(timeMax)) {
    where += ' AND r.cooking_time IS NOT NULL AND r.cooking_time <= ?';
    whereParams.push(timeMax);
  }
  if (Number.isFinite(timeMin)) {
    where += ' AND r.cooking_time >= ?';
    whereParams.push(timeMin);
  }

  const servingsMin = Number.parseInt(req.query.minServings, 10);
  const servingsMax = Number.parseInt(req.query.maxServings, 10);
  if (Number.isFinite(servingsMin)) {
    where += ' AND r.servings IS NOT NULL AND r.servings >= ?';
    whereParams.push(servingsMin);
  }
  if (Number.isFinite(servingsMax)) {
    where += ' AND r.servings <= ?';
    whereParams.push(servingsMax);
  }

  if (req.query.mine === '1') {
    if (!req.user) return res.status(401).json({ error: 'Требуется авторизация' });
    where += ' AND r.author_id = ?';
    whereParams.push(req.user.id);
  }

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, Number.parseInt(req.query.limit, 10) || 6));
  const sort = SORTS[req.query.sort] ? req.query.sort : 'newest';

  const { total } = db
    .prepare(`SELECT COUNT(*) AS total FROM recipes r WHERE ${where}`)
    .get(...whereParams);
  const pages = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(page, pages);
  const offset = (current - 1) * limit;

  const rows = db
    .prepare(`${recipeSelect} WHERE ${where} ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`)
    .all(userId, ...whereParams, limit, offset);

  res.json({
    items: rows.map(serialize),
    total,
    page: current,
    limit,
    pages,
    sort,
  });
});

recipesRouter.get('/:id', authOptional, (req, res) => {
  const recipe = findRecipe(Number(req.params.id), req.user?.id ?? 0);
  if (!recipe) return res.status(404).json({ error: 'Рецепт не найден' });
  res.json({ recipe });
});

recipesRouter.post('/', authRequired, upload.single('image'), (req, res) => {
  const parsed = parseRecipeBody(req.body);
  if (!parsed.success) {
    removeUpload(req.file?.filename);
    return res.status(400).json({ error: 'Проверьте введённые данные', details: formatIssues(parsed.error) });
  }
  const data = parsed.data;
  const image = req.file ? `/uploads/${req.file.filename}` : null;

  const id = transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO recipes (title, description, instructions, cooking_time, servings, image, author_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        data.title,
        data.description,
        data.instructions,
        data.cookingTime ?? null,
        data.servings ?? null,
        image,
        req.user.id,
      );
    const recipeId = Number(info.lastInsertRowid);
    saveIngredients(recipeId, data.ingredients);
    return recipeId;
  });

  res.status(201).json({ recipe: findRecipe(id, req.user.id) });
});

recipesRouter.put('/:id', authRequired, upload.single('image'), (req, res) => {
  const recipe = findRecipe(Number(req.params.id), req.user.id);
  if (!recipe) {
    removeUpload(req.file?.filename);
    return res.status(404).json({ error: 'Рецепт не найден' });
  }
  if (recipe.author.id !== req.user.id && req.user.role !== 'admin') {
    removeUpload(req.file?.filename);
    return res.status(403).json({ error: 'Вы можете редактировать только свои рецепты' });
  }

  const parsed = parseRecipeBody(req.body);
  if (!parsed.success) {
    removeUpload(req.file?.filename);
    return res.status(400).json({ error: 'Проверьте введённые данные', details: formatIssues(parsed.error) });
  }
  const data = parsed.data;

  let image = recipe.image;
  if (req.file) {
    removeUpload(recipe.image);
    image = `/uploads/${req.file.filename}`;
  } else if (req.body.removeImage === '1') {
    removeUpload(recipe.image);
    image = null;
  }

  transaction(() => {
    db.prepare(
      `UPDATE recipes
       SET title = ?, description = ?, instructions = ?, cooking_time = ?, servings = ?, image = ?
       WHERE id = ?`,
    ).run(
      data.title,
      data.description,
      data.instructions,
      data.cookingTime ?? null,
      data.servings ?? null,
      image,
      recipe.id,
    );
    saveIngredients(recipe.id, data.ingredients);
  });

  res.json({ recipe: findRecipe(recipe.id, req.user.id) });
});

recipesRouter.delete('/:id', authRequired, (req, res) => {
  const recipe = findRecipe(Number(req.params.id), req.user.id);
  if (!recipe) return res.status(404).json({ error: 'Рецепт не найден' });
  if (recipe.author.id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Вы можете удалять только свои рецепты' });
  }

  db.prepare('DELETE FROM recipes WHERE id = ?').run(recipe.id);
  removeUpload(recipe.image);
  res.status(204).end();
});
