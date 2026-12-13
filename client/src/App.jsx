import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Protected from './components/Protected.jsx';
import Login from './pages/Login.jsx';
import RecipeList from './pages/RecipeList.jsx';
import RecipeDetail from './pages/RecipeDetail.jsx';
import RecipeForm from './pages/RecipeForm.jsx';
import Favorites from './pages/Favorites.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="brand">Сборник</Link>
          <nav className="nav">
            <NavLink to="/" end>Рецепты</NavLink>
            {user && <NavLink to="/favorites">Избранное</NavLink>}
            {user && <NavLink to="/recipes/new">Добавить рецепт</NavLink>}
          </nav>
          <div className="user-box">
            {user ? (
              <>
                <span className="user-name">{user.name}</span>
                <button type="button" className="btn btn-ghost btn-small" onClick={logout}>
                  Выйти
                </button>
              </>
            ) : (
              <Link className="btn btn-small" to="/login">Войти</Link>
            )}
          </div>
        </div>
      </header>

      <main className="main">
        <Routes>
          <Route path="/" element={<RecipeList />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/recipes/new"
            element={
              <Protected>
                <RecipeForm />
              </Protected>
            }
          />
          <Route path="/recipes/:id" element={<RecipeDetail />} />
          <Route
            path="/recipes/:id/edit"
            element={
              <Protected>
                <RecipeForm />
              </Protected>
            }
          />
          <Route
            path="/favorites"
            element={
              <Protected>
                <Favorites />
              </Protected>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="footer">
        <div className="container">
          <span>Сборник рецептов</span>
          <a href="/api-docs" target="_blank" rel="noreferrer">API</a>
        </div>
      </footer>
    </div>
  );
}
