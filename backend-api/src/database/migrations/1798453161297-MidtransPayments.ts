import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Payment gateway pindah dari Duitku ke Midtrans Snap. */
export class MidtransPayments1798453161297 implements MigrationInterface {
  name = 'MidtransPayments1798453161297';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`payment_transactions\` CHANGE \`reference\` \`snap_token\` varchar(50) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`payment_transactions\` DROP COLUMN \`fee\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`payment_transactions\` MODIFY \`payment_code\` varchar(20) NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`payment_transactions\` MODIFY \`payment_code\` varchar(5) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`payment_transactions\` ADD \`fee\` int UNSIGNED NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE \`payment_transactions\` CHANGE \`snap_token\` \`reference\` varchar(50) NOT NULL`,
    );
  }
}
