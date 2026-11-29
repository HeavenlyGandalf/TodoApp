// Config types derived from env.schema.ts
// Used by bootstrap.ts and other modules via dependency injection

export interface AppConfig {
  env: {
    NODE_ENV: string;
    PORT: number;
    MOODLE_LOGIN: string;
    MOODLE_FULL_NAME: string;
    API_TOKEN: string;
    DATABASE_URL: string;
    DATABASE_SSL: boolean;
    PUBLIC_URL?: string;
  };
  database: {
    url: string;
    ssl: boolean;
  };
  author: {
    login: string;
    fullName: string;
  };
  api: {
    token: string;
    publicUrl: string;
  };
}
