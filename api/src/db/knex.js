// Knex instance factory (MariaDB through mysql2).
import knex from 'knex';
import path from 'node:path';
import { API_ROOT } from '../config.js';

export const MIGRATIONS_DIR = path.join(API_ROOT, 'src', 'db', 'migrations');

export function createDb(dbConfig) {
  return knex({
    client: 'mysql2',
    // Errors carry the SQL with "?" placeholders only: bound values (names, phones, messages,
    // IPs) must never reach the logs.
    compileSqlOnError: false,
    connection: {
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
      database: dbConfig.database,
      charset: 'utf8mb4',
      timezone: 'Z', // all DATETIME values are UTC
      dateStrings: false,
    },
    pool: {
      min: 0,
      max: 5,
      // Session in UTC so CURRENT_TIMESTAMP defaults match the UTC values the API writes.
      afterCreate(conn, done) {
        conn.query("SET time_zone = '+00:00'", (err) => done(err, conn));
      },
    },
    migrations: {
      directory: MIGRATIONS_DIR,
      tableName: 'knex_migrations',
      loadExtensions: ['.js'],
    },
  });
}
