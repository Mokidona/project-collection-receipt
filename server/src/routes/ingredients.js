import { Router } from 'express';
import { db } from '../db.js';

export const ingredientsRouter = Router();

ingredientsRouter.get('/', (req, res) => {
  const q = String(req.query.q || '').trim();
  const rows = q
    ? db.prepare('SELECT id, name FROM ingredients WHERE name LIKE ? ORDER BY name').all(`%${q}%`)
    : db.prepare('SELECT id, name FROM ingredients ORDER BY name').all();
  res.json({ items: rows });
});
