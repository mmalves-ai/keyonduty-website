// SMS consent confirmation (double opt-in). The website stores a consent record for the number
// typed into the form; nothing proves the number's owner typed it. When SMS sending starts, a
// confirmation text goes out first and only a record with confirmed_at set counts as consent.

export async function up(knex) {
  await knex.schema.alterTable('sms_consents', (t) => {
    // Set when the confirmation reply is received; NULL = submitted on the website only.
    t.specificType('confirmed_at', 'DATETIME(3)').nullable().after('consented_at');
  });
}

export async function down(knex) {
  await knex.schema.alterTable('sms_consents', (t) => {
    t.dropColumn('confirmed_at');
  });
}
