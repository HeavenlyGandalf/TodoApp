import { Typography } from 'antd';
import { useAuth } from '../features/auth/model/AuthContext';
import { AuthScreen } from '../features/auth/ui/AuthScreen';
import { TasksScreen } from './TasksScreen';
export function App() {
  const auth = useAuth();
  return (
    <main>
      <Typography.Title>Список дел</Typography.Title>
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
    </main>
  );
}
