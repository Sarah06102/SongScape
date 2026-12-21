// Runs any .sql files in migrations/ that haven't been run yet, in name order
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../config/db';

const migrationsDir = path.join(__dirname, '..', 'migrations');

const run = async () => {
    // Remembers which migrations already ran
    await pool.query(`
        create table if not exists schema_migrations (
            name text primary key,
            ran_at timestamptz not null default now()
        )
    `);

    const { rows } = await pool.query<{ name: string }>('select name from schema_migrations');
    const done = new Set(rows.map(row => row.name));
    const files = (await readdir(migrationsDir)).filter(file => file.endsWith('.sql')).sort();

    for (const file of files) {
        if (done.has(file)) continue;

        const sql = await readFile(path.join(migrationsDir, file), 'utf8');
        const client = await pool.connect();
        try {
            // Runs each migration all-or-nothing
            await client.query('begin');
            await client.query(sql);
            await client.query('insert into schema_migrations (name) values ($1)', [file]);
            await client.query('commit');
            console.log(`Ran ${file}`);
        } catch (error) {
            await client.query('rollback');
            throw error;
        } finally {
            client.release();
        }
    }

    console.log('Database is up to date.');
};

run()
    .catch(error => {
        console.error('Migration failed:', error);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
