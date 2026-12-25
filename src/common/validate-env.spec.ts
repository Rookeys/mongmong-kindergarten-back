import { validateEnv } from './validate-env';

const PRODUCTION_ENV = {
  NODE_ENV: 'production',
  DB_TYPE: 'postgres',
  DB_HOST: 'db',
  DB_PORT: '5432',
  DB_USERNAME: 'app',
  DB_PASSWORD: 'password',
  DB_DATABASE: 'app',
  CORS_ORIGIN: 'https://example.com',
  CORS_METHODS: 'GET',
  JWT_SECRET: 'x'.repeat(32),
  KAKAO_APP_ID: '1000',
};

describe('validateEnv', () => {
  it('운영 환경변수가 모두 있으면 통과한다', () => {
    expect(validateEnv(PRODUCTION_ENV)).toBe(PRODUCTION_ENV);
  });

  it.each([
    ['KAKAO_APP_ID', ''],
    ['DB_PASSWORD', ''],
    ['JWT_SECRET', 'short'],
    ['synchronize', 'true'],
  ])('운영에서 %s가 %p이면 멈춘다', (key, value) => {
    expect(() => validateEnv({ ...PRODUCTION_ENV, [key]: value })).toThrow(key);
  });

  it('개발에서는 카카오 앱 ID와 DB 비밀번호가 없어도 된다', () => {
    expect(() =>
      validateEnv({
        ...PRODUCTION_ENV,
        NODE_ENV: 'development',
        synchronize: 'true',
        JWT_SECRET: 'dev',
        KAKAO_APP_ID: '',
        DB_PASSWORD: '',
      }),
    ).not.toThrow();
  });
});
