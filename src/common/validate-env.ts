const REQUIRED_KEYS = [
  'DB_TYPE',
  'DB_HOST',
  'DB_PORT',
  'DB_USERNAME',
  'DB_DATABASE',
  'CORS_ORIGIN',
  'CORS_METHODS',
  'JWT_SECRET',
];

const PRODUCTION_REQUIRED_KEYS = ['DB_PASSWORD', 'KAKAO_APP_ID'];

const MIN_JWT_SECRET_LENGTH = 32;

/**
 * 환경변수를 서버가 뜰 때 검사한다. 잘못되면 요청을 받기 전에 멈춘다.
 */
export function validateEnv(
  env: Record<string, string | undefined>,
): Record<string, string | undefined> {
  const isProduction = env.NODE_ENV === 'production';
  const requiredKeys = isProduction
    ? [...REQUIRED_KEYS, ...PRODUCTION_REQUIRED_KEYS]
    : REQUIRED_KEYS;
  const errors = requiredKeys
    .filter((key) => !env[key])
    .map((key) => `${key}가 없습니다.`);
  if (isProduction && env.synchronize === 'true') {
    errors.push(
      '운영에서는 synchronize를 켤 수 없습니다. 마이그레이션을 쓰세요.',
    );
  }
  if (isProduction && (env.JWT_SECRET ?? '').length < MIN_JWT_SECRET_LENGTH) {
    errors.push(`JWT_SECRET은 ${MIN_JWT_SECRET_LENGTH}자 이상이어야 합니다.`);
  }
  if (errors.length > 0) {
    throw new Error(`환경변수 오류:\n- ${errors.join('\n- ')}`);
  }
  return env;
}
