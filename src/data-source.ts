import { join } from 'path';
import { DataSource } from 'typeorm';

/**
 * TypeORM CLI(마이그레이션)용 연결. 앱 실행에는 쓰지 않는다.
 * 환경변수는 pnpm 스크립트(node --env-file)나 컨테이너가 넣어준다.
 */
export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [join(__dirname, 'modules/**/*.entity.js')],
  migrations: [join(__dirname, 'migrations/*.js')],
});
