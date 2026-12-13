/**
 * Clears all Evenly data from MongoDB EXCEPT admin accounts (admins, adminauditlogs).
 * Put this file in:  E:\AIRTRIBE-PRODUCT DEVELOPEMENT\backend\scripts\
 * Run from the backend folder:  node scripts/clear-db.js
 * It first shows what it will delete, then asks you to type DELETE to confirm.
 */
const path = require('path');
const readline = require('readline');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');

const KEEP = ['admins', 'adminauditlogs'];

const ask = (q) => new Promise((resolve) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question(q, (a) => { rl.close(); resolve(a); });
});

(async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) throw new Error('MONGODB_URI is missing from backend/.env');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const db = mongoose.connection.db;
  const names = (await db.listCollections().toArray())
    .map((c) => c.name)
    .filter((n) => !n.startsWith('system.'))
    .sort();

  console.log(`\nDatabase: ${db.databaseName}\n`);
  const toClear = [];
  for (const n of names) {
    const count = await db.collection(n).countDocuments();
    const keep = KEEP.includes(n);
    console.log(`  ${keep ? 'KEEP  ' : 'DELETE'}  ${n.padEnd(24)} ${count} documents`);
    if (!keep && count > 0) toClear.push(n);
  }

  if (!toClear.length) {
    console.log('\nNothing to delete.');
  } else {
    const answer = await ask('\nThis cannot be undone. Type DELETE to clear the collections marked DELETE: ');
    if (answer.trim() !== 'DELETE') {
      console.log('Cancelled. Nothing was deleted.');
    } else {
      for (const n of toClear) {
        const r = await db.collection(n).deleteMany({});
        console.log(`  cleared ${n}: ${r.deletedCount} deleted`);
      }
      console.log('\nDone. Admin accounts were kept. Indexes are unchanged.');
    }
  }
  await mongoose.disconnect();
})().catch(async (e) => {
  console.error('\nERROR:', e.message);
  try { await mongoose.disconnect(); } catch (_) { /* ignore */ }
  process.exit(1);
});
