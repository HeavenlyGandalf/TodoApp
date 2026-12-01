import { AuthProvider } from '../features/auth/model/AuthProvider';
import { App as AntApp, ConfigProvider } from 'antd';
import type { PropsWithChildren } from 'react';

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#335d4b',
          colorText: '#29382f',
          colorTextSecondary: '#6a756d',
          colorBorder: '#d9ded5',
          colorBgContainer: '#ffffff',
          borderRadius: 12,
          fontFamily: "'Manrope', 'Avenir Next', 'Segoe UI', sans-serif",
          fontSize: 15,
          controlHeight: 46,
          colorError: '#a7473c',
        },
      }}
    >
      <AntApp>
        <AuthProvider>{children}</AuthProvider>
      </AntApp>
    </ConfigProvider>
  );
}
