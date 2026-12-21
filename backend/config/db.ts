// Postgres connection pool shared by the whole backend
import 'dotenv/config';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Missing DATABASE_URL');

export const pool = new Pool({ connectionString });
