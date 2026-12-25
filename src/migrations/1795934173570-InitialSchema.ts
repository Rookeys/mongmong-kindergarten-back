import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1795934173570 implements MigrationInterface {
  name = 'InitialSchema1795934173570';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "question_content" ("question_content_id" BIGSERIAL NOT NULL, "question_id" bigint NOT NULL, "locale_type" character varying(10) NOT NULL, "content" text NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_9cd6e9399f23e70044050d63fc0" UNIQUE ("question_id", "locale_type"), CONSTRAINT "PK_c55a7453a0e6f2421ce797391c2" PRIMARY KEY ("question_content_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "question_series" ("question_series_id" BIGSERIAL NOT NULL, "title" character varying(100) NOT NULL, "description" character varying(500), "thumbnail_url" character varying(500), "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_36aaa2d98303e9c2e89917cf2e8" PRIMARY KEY ("question_series_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "question" ("question_id" BIGSERIAL NOT NULL, "question_series_id" bigint NOT NULL, "order_num" integer NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_2911224539e11fed50b7d017a02" UNIQUE ("question_series_id", "order_num"), CONSTRAINT "PK_7c755ccdc03ae2b6206ff00363a" PRIMARY KEY ("question_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "ai_reply" ("ai_reply_id" BIGSERIAL NOT NULL, "letter_id" bigint NOT NULL, "content" text NOT NULL, "is_read" boolean NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_4507f9e394c0811e4f60503b059" PRIMARY KEY ("ai_reply_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_acf4e7187878aa213431b10157" ON "ai_reply" ("letter_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "letter_report" ("letter_report_id" BIGSERIAL NOT NULL, "letter_id" bigint NOT NULL, "reporter_user_id" bigint NOT NULL, "reason_type" character varying(30), "reason_detail" character varying(500), "status" character varying(20) NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_81fa3c5d1d8e4b514a55348958d" UNIQUE ("letter_id", "reporter_user_id"), CONSTRAINT "PK_949bf03657a943ccc534aa1e9a1" PRIMARY KEY ("letter_report_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_78387bb021f6ce4ac6d80e0f40" ON "letter_report" ("letter_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "letter" ("letter_id" BIGSERIAL NOT NULL, "user_id" bigint NOT NULL, "question_id" bigint NOT NULL, "letter_date" date NOT NULL, "answer" text NOT NULL, "mood" character varying(20), "is_private" boolean NOT NULL, "is_private_sns" boolean NOT NULL, "locale_type" character varying(10) NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_787523b7c686f2e72b514024655" UNIQUE ("user_id", "letter_date"), CONSTRAINT "PK_19ffc8daadd750e8c72eaf201eb" PRIMARY KEY ("letter_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_82a3cf5a610def9320fcfeed65" ON "letter" ("question_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "letter_reaction" ("letter_reaction_id" BIGSERIAL NOT NULL, "letter_id" bigint NOT NULL, "user_id" bigint NOT NULL, "reaction_type" character varying(20) NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_3a99c8767e69d38fb946308438c" UNIQUE ("letter_id", "user_id"), CONSTRAINT "PK_3ca3db207c1fe222b3130d58b2d" PRIMARY KEY ("letter_reaction_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "item" ("item_id" BIGSERIAL NOT NULL, "name" character varying(100) NOT NULL, "item_type" character varying(20) NOT NULL, "image_url" character varying(500) NOT NULL, "cost" integer NOT NULL DEFAULT '0', "is_on_sale" boolean NOT NULL DEFAULT true, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_8b21aa99996acd87a00c0ce553a" PRIMARY KEY ("item_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "character_item_map" ("character_item_map_id" BIGSERIAL NOT NULL, "character_id" bigint NOT NULL, "item_id" bigint NOT NULL, "is_equipped" boolean NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_670456417a32ffa1056eba27236" UNIQUE ("character_id", "item_id"), CONSTRAINT "PK_b9a8668d2d1f1ff21398e41412f" PRIMARY KEY ("character_item_map_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "character_type" ("character_type_id" BIGSERIAL NOT NULL, "name" character varying(50) NOT NULL, "image_url" character varying(500), "is_active" boolean NOT NULL DEFAULT true, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_1f492b33d07e723d4442b2db8db" UNIQUE ("name"), CONSTRAINT "PK_156190dfd55db72d8eacbf47461" PRIMARY KEY ("character_type_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "graduation_card" ("graduation_card_id" BIGSERIAL NOT NULL, "user_id" bigint NOT NULL, "character_id" bigint NOT NULL, "graduated_at" TIMESTAMP WITH TIME ZONE NOT NULL, "level_snapshot" integer NOT NULL, "character_name_snapshot" character varying(50) NOT NULL, "letter_count_snapshot" integer NOT NULL, "top_mood_snapshot" character varying(20), "equipped_items_snapshot" jsonb, "card_image_url" character varying(500), "period_start" date, "period_end" date, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_9acab4567880c9f0e37c2e28323" UNIQUE ("character_id"), CONSTRAINT "PK_aeede73cbe1a315b467dee254f4" PRIMARY KEY ("graduation_card_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7b99cf51f3e43ca767f537ba24" ON "graduation_card" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "characters" ("character_id" BIGSERIAL NOT NULL, "user_id" bigint NOT NULL, "character_type_id" bigint NOT NULL, "cycle_start_date" date NOT NULL, "status" character varying(20) NOT NULL, "graduated_at" TIMESTAMP WITH TIME ZONE, "last_watered_at" TIMESTAMP WITH TIME ZONE, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_16ebe440ec80527cbe335dd1efc" PRIMARY KEY ("character_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_5d8c84cfcf7f8f49794f661e56" ON "characters" ("user_id") WHERE status = 'growing'`,
    );
    await queryRunner.query(
      `CREATE TABLE "ad_view_log" ("ad_view_log_id" BIGSERIAL NOT NULL, "user_id" bigint NOT NULL, "ad_type" character varying(30) NOT NULL, "view_date" date NOT NULL, "reward_amount" integer NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_f541e105ed17046045930b1affc" PRIMARY KEY ("ad_view_log_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b3798d0ac468033968a7459f21" ON "ad_view_log" ("user_id", "view_date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "reward_history" ("reward_history_id" BIGSERIAL NOT NULL, "user_id" bigint NOT NULL, "type" character varying(30) NOT NULL, "amount" integer NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_0ecb762822df688a6aff414b4e5" PRIMARY KEY ("reward_history_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_31ed7f8516eaf7fcd5b84bb7f4" ON "reward_history" ("user_id", "created_date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "user_block" ("user_block_id" BIGSERIAL NOT NULL, "blocker_user_id" bigint NOT NULL, "blocked_user_id" bigint NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_38774b40000b0fd58b5bf818416" UNIQUE ("blocker_user_id", "blocked_user_id"), CONSTRAINT "PK_10c36f0ef661c8751ef65840d29" PRIMARY KEY ("user_block_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_device" ("user_device_id" BIGSERIAL NOT NULL, "user_id" bigint NOT NULL, "device_token" character varying(255) NOT NULL, "platform" character varying(10) NOT NULL, "app_version" character varying(20), "last_active_date" TIMESTAMP WITH TIME ZONE, "use_yn" boolean NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_4e287764ec9564fd6e1d65644f2" PRIMARY KEY ("user_device_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_invite" ("user_invite_id" BIGSERIAL NOT NULL, "inviter_user_id" bigint NOT NULL, "invitee_user_id" bigint NOT NULL, "invite_code" character varying(20) NOT NULL, "reward_given_yn" boolean NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_c3497dd4916caeff3a166ce222a" UNIQUE ("invitee_user_id"), CONSTRAINT "PK_a12516a4294ec8d66e27a5dfe58" PRIMARY KEY ("user_invite_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_setting" ("user_setting_id" BIGSERIAL NOT NULL, "user_id" bigint NOT NULL, "locale_type" character varying(10) NOT NULL, "set_letter_is_private" boolean NOT NULL, "set_letter_is_private_sns" boolean NOT NULL, "push_enabled" boolean NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_94922c04577bc2bc75f2faba53d" UNIQUE ("user_id"), CONSTRAINT "PK_585aa36c3f2676c960b0fc554dc" PRIMARY KEY ("user_setting_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user" ("user_id" BIGSERIAL NOT NULL, "question_series_id" bigint, "email" character varying(255), "password" character varying(255), "nickname" character varying(50), "login_type" character varying(20) NOT NULL, "provider_id" character varying(255), "reward_count" integer NOT NULL DEFAULT '0', "ai_reply_cycle" integer NOT NULL DEFAULT '0', "my_invite_code" character varying(20) NOT NULL, "status" character varying(20) NOT NULL, "role" character varying(20) NOT NULL DEFAULT 'user', "terms_agreed_at" TIMESTAMP WITH TIME ZONE, "last_login_date" TIMESTAMP WITH TIME ZONE, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_e12875dfb3b1d92d7d7c5377e22" UNIQUE ("email"), CONSTRAINT "UQ_bd7d82ee33d8c829de76fb3955f" UNIQUE ("my_invite_code"), CONSTRAINT "PK_758b8ce7c18b9d347461b30228d" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_7cbf6cd19c23818d46813ec312" ON "user" ("login_type", "provider_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "notice" ("notice_id" BIGSERIAL NOT NULL, "type" character varying(20) NOT NULL, "title" character varying(200) NOT NULL, "content" text NOT NULL, "is_published" boolean NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_71d66677ee1d653c787e29c38a0" PRIMARY KEY ("notice_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "refresh_token" ("refresh_token_id" BIGSERIAL NOT NULL, "user_id" bigint NOT NULL, "token_hash" character varying(64) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "created_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_f0812282fad2e352cdaf83ef0a9" UNIQUE ("token_hash"), CONSTRAINT "PK_38622f85836f4e77b3230e39f31" PRIMARY KEY ("refresh_token_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6bbe63d2fe75e7f0ba1710351d" ON "refresh_token" ("user_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "question_content" ADD CONSTRAINT "FK_36206137726b376216e7717e0d5" FOREIGN KEY ("question_id") REFERENCES "question"("question_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "question" ADD CONSTRAINT "FK_8ffb8cb5e55348a68f8053ae989" FOREIGN KEY ("question_series_id") REFERENCES "question_series"("question_series_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_reply" ADD CONSTRAINT "FK_acf4e7187878aa213431b101578" FOREIGN KEY ("letter_id") REFERENCES "letter"("letter_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter_report" ADD CONSTRAINT "FK_78387bb021f6ce4ac6d80e0f405" FOREIGN KEY ("letter_id") REFERENCES "letter"("letter_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter_report" ADD CONSTRAINT "FK_ac9d836444b44c38d10f778e2e2" FOREIGN KEY ("reporter_user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter" ADD CONSTRAINT "FK_340e1f56fc2cc649ad9b607b0cd" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter" ADD CONSTRAINT "FK_82a3cf5a610def9320fcfeed656" FOREIGN KEY ("question_id") REFERENCES "question"("question_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter_reaction" ADD CONSTRAINT "FK_6a9faa245f2ada08d58bf293db1" FOREIGN KEY ("letter_id") REFERENCES "letter"("letter_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter_reaction" ADD CONSTRAINT "FK_567026770fd704902f45360d3db" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "character_item_map" ADD CONSTRAINT "FK_f59fd766b7f38ce69eba8f0b808" FOREIGN KEY ("character_id") REFERENCES "characters"("character_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "character_item_map" ADD CONSTRAINT "FK_9776e344de3e6e2ed7950609e52" FOREIGN KEY ("item_id") REFERENCES "item"("item_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "graduation_card" ADD CONSTRAINT "FK_7b99cf51f3e43ca767f537ba248" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "graduation_card" ADD CONSTRAINT "FK_9acab4567880c9f0e37c2e28323" FOREIGN KEY ("character_id") REFERENCES "characters"("character_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "characters" ADD CONSTRAINT "FK_c6e648aeaab79e4213def02aba8" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "characters" ADD CONSTRAINT "FK_4b883f5e7471872d9f25937f4d8" FOREIGN KEY ("character_type_id") REFERENCES "character_type"("character_type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ad_view_log" ADD CONSTRAINT "FK_627fee8e3dd7dd046dc17804029" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reward_history" ADD CONSTRAINT "FK_0962a3e1800932686970f91a4e5" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_block" ADD CONSTRAINT "FK_287539427bc2df669b7d5d05cde" FOREIGN KEY ("blocker_user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_block" ADD CONSTRAINT "FK_355ea0da4ad6e9eedf6243ea948" FOREIGN KEY ("blocked_user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_device" ADD CONSTRAINT "FK_4875276d131a82b6792e73b9b1a" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_invite" ADD CONSTRAINT "FK_d7cd589f5023d103ce79ed0788f" FOREIGN KEY ("inviter_user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_invite" ADD CONSTRAINT "FK_c3497dd4916caeff3a166ce222a" FOREIGN KEY ("invitee_user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_setting" ADD CONSTRAINT "FK_94922c04577bc2bc75f2faba53d" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD CONSTRAINT "FK_b85e18a7c76aa7dff1ee64bf93d" FOREIGN KEY ("question_series_id") REFERENCES "question_series"("question_series_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_token" ADD CONSTRAINT "FK_6bbe63d2fe75e7f0ba1710351d4" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "refresh_token" DROP CONSTRAINT "FK_6bbe63d2fe75e7f0ba1710351d4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP CONSTRAINT "FK_b85e18a7c76aa7dff1ee64bf93d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_setting" DROP CONSTRAINT "FK_94922c04577bc2bc75f2faba53d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_invite" DROP CONSTRAINT "FK_c3497dd4916caeff3a166ce222a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_invite" DROP CONSTRAINT "FK_d7cd589f5023d103ce79ed0788f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_device" DROP CONSTRAINT "FK_4875276d131a82b6792e73b9b1a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_block" DROP CONSTRAINT "FK_355ea0da4ad6e9eedf6243ea948"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_block" DROP CONSTRAINT "FK_287539427bc2df669b7d5d05cde"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reward_history" DROP CONSTRAINT "FK_0962a3e1800932686970f91a4e5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ad_view_log" DROP CONSTRAINT "FK_627fee8e3dd7dd046dc17804029"`,
    );
    await queryRunner.query(
      `ALTER TABLE "characters" DROP CONSTRAINT "FK_4b883f5e7471872d9f25937f4d8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "characters" DROP CONSTRAINT "FK_c6e648aeaab79e4213def02aba8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "graduation_card" DROP CONSTRAINT "FK_9acab4567880c9f0e37c2e28323"`,
    );
    await queryRunner.query(
      `ALTER TABLE "graduation_card" DROP CONSTRAINT "FK_7b99cf51f3e43ca767f537ba248"`,
    );
    await queryRunner.query(
      `ALTER TABLE "character_item_map" DROP CONSTRAINT "FK_9776e344de3e6e2ed7950609e52"`,
    );
    await queryRunner.query(
      `ALTER TABLE "character_item_map" DROP CONSTRAINT "FK_f59fd766b7f38ce69eba8f0b808"`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter_reaction" DROP CONSTRAINT "FK_567026770fd704902f45360d3db"`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter_reaction" DROP CONSTRAINT "FK_6a9faa245f2ada08d58bf293db1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter" DROP CONSTRAINT "FK_82a3cf5a610def9320fcfeed656"`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter" DROP CONSTRAINT "FK_340e1f56fc2cc649ad9b607b0cd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter_report" DROP CONSTRAINT "FK_ac9d836444b44c38d10f778e2e2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "letter_report" DROP CONSTRAINT "FK_78387bb021f6ce4ac6d80e0f405"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_reply" DROP CONSTRAINT "FK_acf4e7187878aa213431b101578"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question" DROP CONSTRAINT "FK_8ffb8cb5e55348a68f8053ae989"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_content" DROP CONSTRAINT "FK_36206137726b376216e7717e0d5"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6bbe63d2fe75e7f0ba1710351d"`,
    );
    await queryRunner.query(`DROP TABLE "refresh_token"`);
    await queryRunner.query(`DROP TABLE "notice"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7cbf6cd19c23818d46813ec312"`,
    );
    await queryRunner.query(`DROP TABLE "user"`);
    await queryRunner.query(`DROP TABLE "user_setting"`);
    await queryRunner.query(`DROP TABLE "user_invite"`);
    await queryRunner.query(`DROP TABLE "user_device"`);
    await queryRunner.query(`DROP TABLE "user_block"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_31ed7f8516eaf7fcd5b84bb7f4"`,
    );
    await queryRunner.query(`DROP TABLE "reward_history"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b3798d0ac468033968a7459f21"`,
    );
    await queryRunner.query(`DROP TABLE "ad_view_log"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5d8c84cfcf7f8f49794f661e56"`,
    );
    await queryRunner.query(`DROP TABLE "characters"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7b99cf51f3e43ca767f537ba24"`,
    );
    await queryRunner.query(`DROP TABLE "graduation_card"`);
    await queryRunner.query(`DROP TABLE "character_type"`);
    await queryRunner.query(`DROP TABLE "character_item_map"`);
    await queryRunner.query(`DROP TABLE "item"`);
    await queryRunner.query(`DROP TABLE "letter_reaction"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_82a3cf5a610def9320fcfeed65"`,
    );
    await queryRunner.query(`DROP TABLE "letter"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_78387bb021f6ce4ac6d80e0f40"`,
    );
    await queryRunner.query(`DROP TABLE "letter_report"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_acf4e7187878aa213431b10157"`,
    );
    await queryRunner.query(`DROP TABLE "ai_reply"`);
    await queryRunner.query(`DROP TABLE "question"`);
    await queryRunner.query(`DROP TABLE "question_series"`);
    await queryRunner.query(`DROP TABLE "question_content"`);
  }
}
