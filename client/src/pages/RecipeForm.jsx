import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

const emptyRow = () => ({ name: '', amount: '' });

export default function RecipeForm() {
  const { id } = useParams();
  const edit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [form, setForm] = useState({
    title: '',
    description: '',
    instructions: '',
    cookingTime: '',
    servings: '',
  });
  const [rows, setRows] = useState([emptyRow()]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [image, setImage] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [error, setError] = useState('');
  const [details, setDetails] = useState([]);
  const [loading, setLoading] = useState(edit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!edit) return;
    setLoading(true);
    api
      .get(`/api/recipes/${id}`)
      .then(({ recipe }) => {
        if (user.id !== recipe.author.id && user.role !== 'admin') {
          navigate('/', { replace: true });
          return;
        }
        setForm({
          title: recipe.title,
          description: recipe.description ?? '',
          instructions: recipe.instructions,
          cookingTime: recipe.cookingTime ?? '',
          servings: recipe.servings ?? '',
        });
        setRows(
          recipe.ingredients.length
            ? recipe.ingredients.map((item) => ({ name: item.name, amount: item.amount ?? '' }))
            : [emptyRow()],
        );
        setImage(recipe.image ?? null);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edit, id]);

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function updateRow(index, key, value) {
    setRows((items) => items.map((row, idx) => (idx === index ? { ...row, [key]: value } : row)));
  }

  function addRow() {
    setRows((items) => [...items, emptyRow()]);
  }

  function removeRow(index) {
    setRows((items) => (items.length > 1 ? items.filter((_, idx) => idx !== index) : items));
  }

  function pickFile(event) {
    const next = event.target.files?.[0] ?? null;
    setFile(next);
    setRemoveImage(false);
    setPreview(next ? URL.createObjectURL(next) : '');
  }

  function clearImage() {
    setFile(null);
    setPreview('');
    setRemoveImage(true);
  }

  function fieldError(field) {
    return details.find((item) => item.field === field)?.message;
  }

  function validate() {
    const issues = [];
    if (form.title.trim().length < 2) {
      issues.push({ field: 'title', message: 'Название должно быть не короче 2 символов' });
    }
    if (form.instructions.trim().length < 10) {
      issues.push({ field: 'instructions', message: 'Описание приготовления должно быть не короче 10 символов' });
    }
    if (!rows.some((row) => row.name.trim())) {
      issues.push({ field: 'ingredients', message: 'Добавьте хотя бы один ингредиент с названием' });
    }
    for (const field of ['cookingTime', 'servings']) {
      const value = form[field];
      if (value !== '' && (!Number.isFinite(Number(value)) || Number(value) <= 0 || !Number.isInteger(Number(value)))) {
        issues.push({ field, message: 'Введите положительное целое число' });
      }
    }
    if (file && file.size > 5 * 1024 * 1024) {
      issues.push({ field: 'image', message: 'Файл больше 5 МБ' });
    }
    return issues;
  }

  async function submit(event) {
    event.preventDefault();
    const issues = validate();
    if (issues.length) {
      setDetails(issues);
      setError('Проверьте введённые данные');
      return;
    }

    setSaving(true);
    setError('');
    setDetails([]);

    const data = new FormData();
    data.append('title', form.title.trim());
    data.append('description', form.description.trim());
    data.append('instructions', form.instructions.trim());
    if (form.cookingTime !== '') data.append('cookingTime', form.cookingTime);
    if (form.servings !== '') data.append('servings', form.servings);
    data.append(
      'ingredients',
      JSON.stringify(
        rows
          .filter((row) => row.name.trim())
          .map((row) => ({ name: row.name.trim(), amount: row.amount.trim() })),
      ),
    );
    if (file) data.append('image', file);
    if (edit && removeImage) data.append('removeImage', '1');

    try {
      const result = edit
        ? await api.putForm(`/api/recipes/${id}`, data)
        : await api.postForm('/api/recipes', data);
      navigate(`/recipes/${result.recipe.id}`);
    } catch (err) {
      setError(err.message);
      setDetails(err.details ?? []);
      setSaving(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  if (loading) {
    return (
      <div className="container">
        <p className="muted">Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="container narrow">
      <Link to={edit ? `/recipes/${id}` : '/'} className="back-link">
        ← Назад
      </Link>
      <h1>{edit ? 'Редактирование рецепта' : 'Новый рецепт'}</h1>

      <form className="form" onSubmit={submit} noValidate>
        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <label className="field">
          <span>Название *</span>
          <input
            name="title"
            value={form.title}
            onChange={update}
            placeholder="Например, сырники"
            maxLength={120}
          />
          {fieldError('title') && <small className="error-text">{fieldError('title')}</small>}
        </label>

        <label className="field">
          <span>Краткое описание</span>
          <input
            name="description"
            value={form.description}
            onChange={update}
            placeholder="Одно предложение о блюде"
            maxLength={1000}
          />
          {fieldError('description') && <small className="error-text">{fieldError('description')}</small>}
        </label>

        <div className="form-grid">
          <label className="field">
            <span>Время, мин</span>
            <input
              name="cookingTime"
              inputMode="numeric"
              value={form.cookingTime}
              onChange={update}
              placeholder="30"
            />
            {fieldError('cookingTime') && <small className="error-text">{fieldError('cookingTime')}</small>}
          </label>
          <label className="field">
            <span>Порций</span>
            <input
              name="servings"
              inputMode="numeric"
              value={form.servings}
              onChange={update}
              placeholder="4"
            />
            {fieldError('servings') && <small className="error-text">{fieldError('servings')}</small>}
          </label>
        </div>

        <div className="field">
          <span>Ингредиенты *</span>
          {fieldError('ingredients') && <small className="error-text">{fieldError('ingredients')}</small>}
          <div className="ingredient-editor">
            {rows.map((row, index) => (
              <div className="ingredient-row" key={index}>
                <input
                  value={row.name}
                  onChange={(event) => updateRow(index, 'name', event.target.value)}
                  placeholder="Ингредиент"
                  aria-label={`Ингредиент ${index + 1}`}
                />
                <input
                  value={row.amount}
                  onChange={(event) => updateRow(index, 'amount', event.target.value)}
                  placeholder="Количество"
                  aria-label={`Количество ${index + 1}`}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => removeRow(index)}
                  disabled={rows.length === 1}
                  aria-label="Удалить ингредиент"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-small" onClick={addRow}>+ Добавить ингредиент</button>
        </div>

        <label className="field">
          <span>Приготовление *</span>
          <textarea
            name="instructions"
            rows={7}
            value={form.instructions}
            onChange={update}
            placeholder="Опишите шаги, каждый с новой строки"
            maxLength={5000}
          />
          {fieldError('instructions') && <small className="error-text">{fieldError('instructions')}</small>}
        </label>

        <div className="field">
          <span>Фото</span>
          {preview && <img className="image-preview" src={preview} alt="Предпросмотр" />}
          {!preview && image && !removeImage && (
            <img className="image-preview" src={image} alt="Текущее фото" />
          )}
          <label className="file-input">
            <input type="file" accept="image/*" onChange={pickFile} />
            <span className="btn btn-small">Выбрать фото</span>
            <span className="muted small">{file ? file.name : 'Файл не выбран'}</span>
          </label>
          {((image && !removeImage) || preview) && (
            <button type="button" className="btn btn-ghost btn-small" onClick={clearImage}>
              Убрать фото
            </button>
          )}
          {fieldError('image') && <small className="error-text">{fieldError('image')}</small>}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Сохранение...' : edit ? 'Сохранить изменения' : 'Добавить рецепт'}
          </button>
          <Link className="btn btn-ghost" to={edit ? `/recipes/${id}` : '/'}>Отмена</Link>
        </div>
      </form>
    </div>
  );
}
