import { Alert, Button, Card, Input, Space, Typography } from 'antd';
import { useRef, useState } from 'react';
import { useAuth } from '../model/AuthContext';
export function AuthScreen() {
  const { login, isAuthenticating, error } = useAuth();
  const [token, setToken] = useState('');
  const submitting = useRef(false);
  return (
    <Card title="Вход">
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!token || submitting.current || isAuthenticating) return;
          submitting.current = true;
          try {
            if (await login(token)) setToken('');
          } finally {
            submitting.current = false;
          }
        }}
      >
        <Space orientation="vertical" style={{ width: '100%' }}>
          <Typography.Text>Введите токен доступа</Typography.Text>
          <label htmlFor="auth-token">Токен</label>
          <Input.Password
            id="auth-token"
            autoComplete="off"
            value={token}
            disabled={isAuthenticating}
            onChange={(event) => setToken(event.target.value)}
          />
          {error && <Alert type="error" title={error} showIcon role="alert" />}
          <Button
            aria-label="Войти"
            htmlType="submit"
            type="primary"
            loading={isAuthenticating}
            disabled={!token}
          >
            Войти
          </Button>
        </Space>
      </form>
    </Card>
  );
}
