// Initial schema of the website API: contact_messages and sms_consents.
// All timestamps are UTC DATETIME(3).

const now = (knex) => knex.raw('CURRENT_TIMESTAMP(3)');

// utf8mb4 / utf8mb4_unicode_ci on every table (MariaDB 11.x would otherwise pick uca1400).
function table(t) {
  t.charset('utf8mb4');
  t.collate('utf8mb4_unicode_ci');
  t.engine('InnoDB');
}

export async function up(knex) {
  await knex.schema.createTable('contact_messages', (t) => {
    table(t);
    t.bigIncrements('id').unsigned().primary();
    t.string('name', 80).notNullable();
    t.string('email', 254).notNullable();
    t.string('company', 120).nullable();
    t.string('phone', 16).nullable(); // optional, U.S. E.164
    t.string('topic', 32).notNullable();
    t.text('message').notNullable();
    t.string('locale', 8).notNullable().defaultTo('en');
    t.string('page_url', 500).nullable();
    t.specificType('ip_hash', 'CHAR(64)').notNullable(); // salted SHA-256, never the raw IP
    t.string('user_agent', 500).nullable();
    t.enu('status', ['new', 'handled', 'spam']).notNullable().defaultTo('new');
    t.specificType('created_at', 'DATETIME(3)').notNullable().defaultTo(now(knex));
    t.index(['created_at']);
    t.index(['status', 'created_at']);
  });

  // SMS opt-in evidence (A2P 10DLC): exact text + version, timestamp, IP, user agent, page URL.
  await knex.schema.createTable('sms_consents', (t) => {
    table(t);
    t.bigIncrements('id').unsigned().primary();
    t.string('phone_enc', 255).notNullable(); // AES-256-GCM of the E.164 number
    t.specificType('phone_hash', 'CHAR(64)').notNullable(); // HMAC-SHA256, for lookups
    t.string('email', 254).nullable();
    t.text('consent_text').notNullable();
    t.string('consent_text_version', 32).notNullable();
    t.specificType('consented_at', 'DATETIME(3)').notNullable().defaultTo(now(knex));
    t.string('ip', 45).notNullable(); // raw IP kept as consent evidence
    t.string('user_agent', 500).nullable();
    t.string('page_url', 500).nullable();
    t.string('locale', 8).notNullable().defaultTo('en');
    t.specificType('revoked_at', 'DATETIME(3)').nullable(); // STOP / opt-out received
    t.index(['phone_hash']);
    t.index(['consented_at']);
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('sms_consents');
  await knex.schema.dropTableIfExists('contact_messages');
}
