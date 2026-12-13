import bcrypt from 'bcryptjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { db, transaction } from './db.js';

const demoRecipes = [
  {
    title: 'Классические блины',
    description: 'Тонкие блины на молоке для завтрака или начинки.',
    cookingTime: 30,
    servings: 4,
    image: '/images/blini.jpg',
    author: 'user',
    ingredients: [
      ['мука', '200 г'],
      ['молоко', '500 мл'],
      ['яйца', '2 шт.'],
      ['сахар', '1 ст. л.'],
      ['соль', '1 щепотка'],
      ['масло растительное', '2 ст. л.'],
    ],
    instructions:
      '1. Взбейте яйца с сахаром и солью.\n2. Влейте половину молока, добавьте муку и размешайте до однородности.\n3. Влейте остальное молоко и растительное масло.\n4. Жарьте на разогретой сковороде по 1–2 минуты с каждой стороны.',
  },
  {
    title: 'Омлет с сыром',
    description: 'Быстрый омлет на завтрак за 10 минут.',
    cookingTime: 10,
    servings: 2,
    image: '/images/omelette.jpg',
    author: 'user',
    ingredients: [
      ['яйца', '3 шт.'],
      ['молоко', '50 мл'],
      ['сыр', '50 г'],
      ['соль', '1 щепотка'],
      ['масло сливочное', '10 г'],
    ],
    instructions:
      '1. Взбейте яйца с молоком и солью.\n2. Растопите масло на сковороде.\n3. Влейте смесь и готовьте на среднем огне 3–4 минуты.\n4. Посыпьте тёртым сыром и накройте крышкой на 1 минуту.',
  },
  {
    title: 'Паста карбонара',
    description: 'Итальянская паста с беконом и сливочным соусом из яиц.',
    cookingTime: 25,
    servings: 2,
    image: '/images/carbonara.jpg',
    author: 'admin',
    ingredients: [
      ['спагетти', '200 г'],
      ['бекон', '100 г'],
      ['яйца', '2 шт.'],
      ['сыр пармезан', '50 г'],
      ['перец чёрный', 'по вкусу'],
      ['соль', 'по вкусу'],
    ],
    instructions:
      '1. Отварите спагетти в подсолённой воде.\n2. Обжарьте бекон до золотистого цвета.\n3. Смешайте яйца с тёртым пармезаном и перцем.\n4. Соедините горячую пасту с беконом, снимите с огня и добавьте яичную смесь. Перемешайте.',
  },
  {
    title: 'Греческий салат',
    description: 'Свежий салат с фетой и оливками.',
    cookingTime: 15,
    servings: 2,
    image: '/images/greek-salad.jpg',
    author: 'user',
    ingredients: [
      ['огурцы', '2 шт.'],
      ['помидоры', '3 шт.'],
      ['перец болгарский', '1 шт.'],
      ['лук красный', '0,5 шт.'],
      ['сыр фета', '100 г'],
      ['оливки', '50 г'],
      ['масло оливковое', '2 ст. л.'],
      ['орегано', 'по вкусу'],
    ],
    instructions:
      '1. Нарежьте овощи крупными кусками.\n2. Добавьте оливки и фету.\n3. Заправьте оливковым маслом.\n4. Посыпьте орегано и аккуратно перемешайте.',
  },
  {
    title: 'Куриный суп с лапшой',
    description: 'Домашний суп на курином бульоне.',
    cookingTime: 60,
    servings: 4,
    image: '/images/chicken-soup.jpg',
    author: 'admin',
    ingredients: [
      ['курица', '500 г'],
      ['вода', '2 л'],
      ['картофель', '3 шт.'],
      ['морковь', '1 шт.'],
      ['лук', '1 шт.'],
      ['лапша', '100 г'],
      ['соль', 'по вкусу'],
      ['зелень', 'по вкусу'],
    ],
    instructions:
      '1. Сварите курицу до готовности и выньте мясо.\n2. Добавьте в бульон нарезанный картофель, морковь и лук.\n3. Варите 15 минут, затем добавьте лапшу.\n4. Верните курицу, посолите и добавьте зелень.',
  },
  {
    title: 'Шоколадный брауни',
    description: 'Плотный шоколадный пирог с хрустящей корочкой.',
    cookingTime: 40,
    servings: 8,
    image: '/images/brownie.jpg',
    author: 'user',
    ingredients: [
      ['шоколад', '200 г'],
      ['масло сливочное', '150 г'],
      ['сахар', '200 г'],
      ['яйца', '3 шт.'],
      ['мука', '100 г'],
      ['соль', '1 щепотка'],
    ],
    instructions:
      '1. Растопите шоколад с маслом на водяной бане.\n2. Взбейте яйца с сахаром и солью.\n3. Смешайте шоколадную массу с яйцами, добавьте муку.\n4. Выпекайте при 180 °C около 25 минут. Остудите и нарежьте квадратами.',
  },
  {
    title: 'Сырники',
    description: 'Нежные творожные сырники на завтрак.',
    cookingTime: 25,
    servings: 3,
    image: '/images/syrniki.jpg',
    author: 'user',
    ingredients: [
      ['творог', '400 г'],
      ['яйца', '1 шт.'],
      ['мука', '3 ст. л.'],
      ['сахар', '2 ст. л.'],
      ['соль', '1 щепотка'],
      ['масло растительное', '2 ст. л.'],
    ],
    instructions:
      '1. Смешайте творог, яйцо, сахар и соль.\n2. Добавьте муку и замесите мягкое тесто.\n3. Сформируйте шайбы и обваляйте их в муке.\n4. Обжарьте на среднем огне по 3–4 минуты с каждой стороны.',
  },
  {
    title: 'Борщ',
    description: 'Классический свекольный суп на говяжьем бульоне.',
    cookingTime: 120,
    servings: 6,
    image: '/images/borscht.jpg',
    author: 'admin',
    ingredients: [
      ['говядина', '500 г'],
      ['свёкла', '2 шт.'],
      ['капуста', '200 г'],
      ['картофель', '3 шт.'],
      ['морковь', '1 шт.'],
      ['лук', '1 шт.'],
      ['томатная паста', '2 ст. л.'],
      ['сметана', '100 г'],
      ['соль', 'по вкусу'],
      ['перец чёрный', 'по вкусу'],
      ['лавровый лист', '2 шт.'],
      ['вода', '2,5 л'],
    ],
    instructions:
      '1. Сварите говядину до готовности, бульон процедите.\n2. Добавьте картофель и варите 10 минут.\n3. Обжарьте свёклу, морковь и лук с томатной пастой.\n4. Добавьте зажарку и капусту, варите 15 минут.\n5. Посолите, поперчите, добавьте лавровый лист и дайте настояться.',
  },
  {
    title: 'Плов с курицей',
    description: 'Рассыпчатый плов с курицей, морковью и зирой.',
    cookingTime: 70,
    servings: 6,
    image: '/images/plov.jpg',
    author: 'admin',
    ingredients: [
      ['рис', '400 г'],
      ['курица', '600 г'],
      ['морковь', '2 шт.'],
      ['лук', '2 шт.'],
      ['чеснок', '1 головка'],
      ['масло растительное', '50 мл'],
      ['зира', 'по вкусу'],
      ['соль', 'по вкусу'],
      ['вода', '800 мл'],
    ],
    instructions:
      '1. Обжарьте курицу на растительном масле.\n2. Добавьте лук и морковь, готовьте 10 минут.\n3. Всыпьте промытый рис, добавьте воду и специи.\n4. Положите головку чеснока, накройте крышкой и готовьте 25 минут на малом огне.',
  },
];

function ingredientId(name) {
  const normalized = name.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM ingredients WHERE name = ?').get(normalized);
  if (existing) return existing.id;
  return Number(db.prepare('INSERT INTO ingredients (name) VALUES (?)').run(normalized).lastInsertRowid);
}

export function seedIfEmpty(verbose = false) {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (count > 0) {
    if (verbose) console.log('База уже содержит данные. Сид пропущен.');
    return false;
  }

  transaction(() => {
    const users = {};
    for (const [key, name, email, password, role] of [
      ['admin', 'Игорь', 'admin@recipe.ru', 'admin123', 'admin'],
      ['user', 'Анна', 'user@recipe.ru', 'user123', 'user'],
    ]) {
      const info = db
        .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
        .run(name, email, bcrypt.hashSync(password, 10), role);
      users[key] = Number(info.lastInsertRowid);
    }

    for (const recipe of demoRecipes) {
      const info = db
        .prepare(
          `INSERT INTO recipes (title, description, instructions, cooking_time, servings, image, author_id)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          recipe.title,
          recipe.description,
          recipe.instructions,
          recipe.cookingTime,
          recipe.servings,
          recipe.image,
          users[recipe.author],
        );
      const recipeId = Number(info.lastInsertRowid);
      for (const [name, amount] of recipe.ingredients) {
        db.prepare(
          'INSERT OR IGNORE INTO recipe_ingredients (recipe_id, ingredient_id, amount) VALUES (?, ?, ?)',
        ).run(recipeId, ingredientId(name), amount);
      }
    }

    db.prepare('INSERT OR IGNORE INTO favorites (user_id, recipe_id) VALUES (?, ?)').run(
      users.user,
      1,
    );
  });

  if (verbose) {
    console.log('Демо-данные добавлены.');
    console.log('Игорь: admin@recipe.ru / admin123');
    console.log('Анна:  user@recipe.ru / user123');
  }
  return true;
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  seedIfEmpty(true);
}
