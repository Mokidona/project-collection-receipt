import jwt from 'jsonwebtoken';
import { db } from './db.js';

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const expiresIn = '7d';

export function signToken(user) {
  return jwt.sign({ id: user.id }, SECRET, { expiresIn });
}

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
  };
}

function readUser(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  try {
    const payload = jwt.verify(token, SECRET);
    return db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(payload.id) ?? null;
  } catch {
    return null;
  }
}

export function authOptional(req, _res, next) {
  req.user = readUser(req);
  next();
}

export function authRequired(req, res, next) {
  const user = readUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }
  req.user = user;
  next();
}

export function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Доступ только для администратора' });
  }
  next();
}
