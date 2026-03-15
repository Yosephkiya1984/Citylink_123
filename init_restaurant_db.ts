
import pg from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

if (!connectionString) {
  console.error("DATABASE_URL or SUPABASE_DB_URL is not set.");
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});

async function run() {
  const client = await pool.connect();
  try {
    console.log("Connected to database. Running Restaurant SQL...");
    const sqlPath = path.join(process.cwd(), 'restaurant_schema.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    await client.query(sql);
    console.log("Restaurant SQL executed successfully.");
  } catch (err) {
    console.error("Error executing SQL:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
