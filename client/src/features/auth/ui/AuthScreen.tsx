import { Alert, Button, Card, Input, Space, Typography } from 'antd';
import { useRef, useState } from 'react';
import { useAuth } from '../model/AuthContext';
export function AuthScreen() {
  const { login, isAuthenticating, error } = useAuth();
  const [token, setToken] = useState('');
  const submitting = useRef(false);
  return (
    <div className="welcome-grid">
      <Card
        className="auth-card"
        title={
          <div>
            <span className="eyebrow">НАЧНЁМ С МАЛЕНЬКОГО</span>
            <h2>Ваши дела ждут вас</h2>
            <p>Войдите в своё пространство</p>
          </div>
        }
      >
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
            <Typography.Text className="auth-note">Введите токен доступа</Typography.Text>
            <label htmlFor="auth-token">Токен</label>
            <Input.Password
              id="auth-token"
              autoComplete="off"
              placeholder="Ваш токен доступа"
              value={token}
              disabled={isAuthenticating}
              onChange={(event) => setToken(event.target.value)}
            />
            {error && <Alert type="error" title={error} showIcon role="alert" />}
            <Button
              className="auth-submit"
              aria-label="Войти"
              htmlType="submit"
              type="primary"
              loading={isAuthenticating}
              disabled={!token}
            >
              Войти <span aria-hidden="true">↗</span>
            </Button>
          </Space>
        </form>
        <p className="privacy-note">
          <span aria-hidden="true">◇</span> Токен остаётся только в текущей сессии
        </p>
      </Card>
      <aside className="welcome-aside" aria-label="О приложении">
        <div className="paper-stack" aria-hidden="true">
          <div className="paper-card">
            <span className="paper-label">ОДНО ДЕЛО ЗА РАЗ</span>
            <div className="paper-line">
              <i>✓</i>
              <span>Собрать мысли</span>
            </div>
            <div className="paper-line">
              <i>✓</i>
              <span>Записать главное</span>
            </div>
            <div className="paper-line paper-line--next">
              <i />
              <span>Сделать первый шаг</span>
            </div>
            <span className="paper-scribble">маленькие шаги, большие планы ↗</span>
          </div>
          <span className="paper-spark">✳</span>
        </div>
        <p className="aside-caption">
          Не нужно успевать всё.
          <br />
          <strong>Начните с самого важного.</strong>
        </p>
      </aside>
    </div>
  );
}
