import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { adminOnly, authRequired, publicUser } from '../auth.js';

export const adminRouter = Router();

adminRouter.use(authRequired, adminOnly);

adminRouter.get('/users', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
         (SELECT COUNT(*) FROM recipes r WHERE r.author_id = u.id) AS recipe_count,
         (SELECT COUNT(*) FROM favorites f WHERE f.user_id = u.id) AS favorite_count
       FROM users u
       ORDER BY u.created_at DESC`,
    )
    .all();
  res.json({
    items: rows.map((row) => ({
      ...publicUser(row),
      recipeCount: row.recipe_count,
      favoriteCount: row.favorite_count,
    })),
  });
});

const roleSchema = z.object({ role: z.enum(['user', 'admin'], { errorMap: () => ({ message: 'Роль должна быть user или admin' }) }) });

adminRouter.patch('/users/:id/role', (req, res) => {
  const id = Number(req.params.id);
  const parsed = roleSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const target = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Пользователь не найден' });
  if (id === req.user.id) {
    return res.status(400).json({ error: 'Нельзя изменить свою роль' });
  }

  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(parsed.data.role, id);
  res.json({ ok: true });
});

adminRouter.delete('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) {
    return res.status(400).json({ error: 'Нельзя удалить свою учётную запись' });
  }
  const target = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Пользователь не найден' });

  if (target.role === 'admin') {
    const admins = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'").get();
    if (admins.count <= 1) {
      return res.status(400).json({ error: 'Нельзя удалить последнего администратора' });
    }
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.status(204).end();
});
