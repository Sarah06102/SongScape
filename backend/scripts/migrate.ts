// `npm run migrate`: brings the database up to date, then exits
import { pool } from '../config/db';
import { runMigrations } from '../db/migrations';

runMigrations()
    .catch(error => {
        console.error('Migration failed:', error);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
