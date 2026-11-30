import { AuthProvider } from '../features/auth/model/AuthProvider';
import { App as AntApp, ConfigProvider } from 'antd';
import type { PropsWithChildren } from 'react';

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <ConfigProvider theme={{ token: { colorPrimary: '#3156c8' } }}>
      <AntApp>
        <AuthProvider>{children}</AuthProvider>
      </AntApp>
    </ConfigProvider>
  );
}
