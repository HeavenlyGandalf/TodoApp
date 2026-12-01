import { useAuth } from '../features/auth/model/AuthContext';
import { AuthScreen } from '../features/auth/ui/AuthScreen';
import { TasksScreen } from './TasksScreen';
export function App() {
  const auth = useAuth();
  return (
    <main className={auth.session ? 'workspace' : 'workspace workspace--welcome'}>
      <header className="brand-bar">
        <a className="wordmark" href="/" aria-label="Дела — главная">
          <span className="brand-symbol" aria-hidden="true">
            ✓
          </span>
          дела<span className="brand-dot">.</span>
        </a>
        <span className="brand-caption">МЕСТО ДЛЯ ВАЖНОГО</span>
        <span className="workspace-label">
          <span aria-hidden="true" />
          Личное пространство
        </span>
      </header>
      <div className="page-intro">
        <p className="eyebrow">
          {auth.session ? 'ВАШ РИТМ. ВАШИ ПЛАНЫ.' : 'ПРОСТОЙ ПЛАН НА КАЖДЫЙ ДЕНЬ'}
        </p>
        <h1>
          {auth.session ? (
            'Всё по порядку.'
          ) : (
            <>
              Меньше шума.
              <br />
              <em>Больше сделанного.</em>
            </>
          )}
        </h1>
        <p className="intro-description">
          {auth.session
            ? 'Освободите голову. Запишите важное и двигайтесь в своём темпе.'
            : 'Соберите мысли, расставьте приоритеты и оставьте место для жизни.'}
        </p>
      </div>
      {auth.session ? (
        <TasksScreen
          key={auth.session.id}
          session={auth.session}
          author={auth.session.author}
          onLogout={auth.logout}
          onUnauthorized={auth.expire}
        />
      ) : (
        <AuthScreen />
      )}
      <footer className="site-footer">
        <span>Дела в порядке — мысли свободны.</span>
        <span>
          Сделано Екатериной Парфеновой <span aria-hidden="true">↗</span>
        </span>
      </footer>
    </main>
  );
}
