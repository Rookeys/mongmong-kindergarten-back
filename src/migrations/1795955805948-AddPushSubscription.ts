import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPushSubscription1795955805948 implements MigrationInterface {
  name = 'AddPushSubscription1795955805948';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "push_subscription" ("push_subscription_id" BIGSERIAL NOT NULL, "user_id" bigint NOT NULL, "endpoint" character varying(1000) NOT NULL, "p256dh" character varying(255) NOT NULL, "auth" character varying(255) NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_27ae9074fc39a09bc1aee263df5" UNIQUE ("endpoint"), CONSTRAINT "PK_29420e3453e63efddf3f1d8f53b" PRIMARY KEY ("push_subscription_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ae9b58d71ea5fff546507fae20" ON "push_subscription" ("user_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "push_subscription" ADD CONSTRAINT "FK_ae9b58d71ea5fff546507fae207" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "push_subscription" DROP CONSTRAINT "FK_ae9b58d71ea5fff546507fae207"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ae9b58d71ea5fff546507fae20"`,
    );
    await queryRunner.query(`DROP TABLE "push_subscription"`);
  }
}
