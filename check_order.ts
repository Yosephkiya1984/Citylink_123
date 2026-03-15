import Database from 'better-sqlite3';
const db = new Database('citylink.db');
const order = db.prepare('SELECT * FROM marketplace_orders WHERE id = ?').get('88ac72b8-cc88-46f6-a92b-a11e9541ccc4');
console.log(order);
