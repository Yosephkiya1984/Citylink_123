
import Database from 'better-sqlite3';
const db = new Database('citylink.db');
const merchants = db.prepare('SELECT * FROM merchants').all();
console.log(JSON.stringify(merchants, null, 2));
