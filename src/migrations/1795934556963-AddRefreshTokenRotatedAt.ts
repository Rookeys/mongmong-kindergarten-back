import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRefreshTokenRotatedAt1795934556963 implements MigrationInterface {
  name = 'AddRefreshTokenRotatedAt1795934556963';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "refresh_token" ADD "rotated_at" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "refresh_token" DROP COLUMN "rotated_at"`,
    );
  }
}
