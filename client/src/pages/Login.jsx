import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { user, startSession } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [details, setDetails] = useState([]);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function switchMode(next) {
    setMode(next);
    setError('');
    setDetails([]);
  }

  function fieldError(field) {
    return details.find((item) => item.field === field)?.message;
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setDetails([]);
    setBusy(true);
    try {
      const path = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = mode === 'login'
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password };
      const data = await api.post(path, body);
      startSession(data);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
      setDetails(err.details ?? []);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <h1>{mode === 'login' ? 'Вход' : 'Регистрация'}</h1>
      <p className="muted">
        {mode === 'login'
          ? 'Войдите, чтобы добавлять рецепты и хранить избранное.'
          : 'Создайте аккаунт, чтобы сохранять рецепты.'}
      </p>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          className={mode === 'login' ? 'tab active' : 'tab'}
          onClick={() => switchMode('login')}
        >
          Вход
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          className={mode === 'register' ? 'tab active' : 'tab'}
          onClick={() => switchMode('register')}
        >
          Регистрация
        </button>
      </div>

      <form className="form" onSubmit={submit} noValidate>
        {error && <div className="alert alert-error" role="alert">{error}</div>}

        {mode === 'register' && (
          <label className="field">
            <span>Имя</span>
            <input
              name="name"
              value={form.name}
              onChange={update}
              placeholder="Ваше имя"
              autoComplete="name"
              required
            />
            {fieldError('name') && <small className="error-text">{fieldError('name')}</small>}
          </label>
        )}

        <label className="field">
          <span>Email</span>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={update}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
          {fieldError('email') && <small className="error-text">{fieldError('email')}</small>}
        </label>

        <label className="field">
          <span>Пароль</span>
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={update}
            placeholder="Не короче 6 символов"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
          />
          {fieldError('password') && <small className="error-text">{fieldError('password')}</small>}
        </label>

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Подождите...' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
        </button>
      </form>
    </div>
  );
}
