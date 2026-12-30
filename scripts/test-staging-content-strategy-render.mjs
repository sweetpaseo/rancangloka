import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getContentStrategyCenterState } from '../src/lib/editorial/content-strategy-center.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function createD1SqliteAdapter(sqliteDb) {
  return {
    prepare(sql) {
      const stmt = sqliteDb.prepare(sql);
      let boundArgs = [];
      const runner = {
        bind(...args) {
          boundArgs = args;
          return runner;
        },
        async first() {
          return stmt.get(...boundArgs) || null;
        },
        async all() {
          return { results: stmt.all(...boundArgs) || [], success: true };
        },
        async run() {
          const info = stmt.run(...boundArgs);
          return { success: true, meta: { changes: Number(info.changes || 0) } };
        }
      };
      return runner;
    }
  };
}

async function test() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE categories (id INTEGER PRIMARY KEY, name TEXT);
    CREATE TABLE articles (id INTEGER PRIMARY KEY, slug TEXT UNIQUE, title TEXT, status TEXT, category_id INTEGER, manual_hold INTEGER DEFAULT 0, published_at DATETIME, focus_keyword TEXT);
  `);
  for (let i = 1; i <= 8; i++) sqlite.exec(`INSERT INTO categories VALUES (${i}, 'Cat ${i}');`);
  
  const m42 = fs.readFileSync(path.join(rootDir, 'db/migrations/0042_unified_topic_lifecycle.sql'), 'utf8');
  sqlite.exec(m42);

  const reconSql = fs.readFileSync(path.join(rootDir, 'state/staging/reconcile_staging_d1.sql'), 'utf8');
  sqlite.exec(reconSql);

  const stagingBackup = JSON.parse(fs.readFileSync(path.join(rootDir, 'state/staging/staging_live_inventory_backup_20261126.json'), 'utf8'))[0].results;
  for (const a of stagingBackup) {
    sqlite.exec(`INSERT OR IGNORE INTO articles (id, slug, title, status, category_id, manual_hold, published_at, focus_keyword) VALUES (${a.id}, '${a.slug}', '${a.title.replace(/'/g, "''")}', '${a.status}', ${a.category_id || 1}, ${a.manual_hold || 0}, '${a.published_at || ''}', '${(a.focus_keyword || '').replace(/'/g, "''")}');`);
  }

  const db = createD1SqliteAdapter(sqlite);
  const state = await getContentStrategyCenterState(db, { ENVIRONMENT: 'staging' });

  console.log('Testing template properties:');
  console.log('- inventory:', Boolean(state.inventory));
  console.log('- inventory.categories length:', state.inventory?.categories?.length);
  console.log('- multiLevelReport:', Boolean(state.multiLevelReport));
  console.log('- intraCategoryImbalances length:', state.multiLevelReport?.intraCategoryImbalances?.length);
  console.log('- subcategories length:', state.multiLevelReport?.subcategories?.length);
  console.log('- crossCategoryImbalances length:', state.multiLevelReport?.crossCategoryImbalances?.length);
  console.log('- topicFamilies length:', state.multiLevelReport?.topicFamilies?.length);
  console.log('- intentDistribution length:', state.multiLevelReport?.intentDistribution?.length);
  console.log('- archetypeDistribution length:', state.multiLevelReport?.archetypeDistribution?.length);
  console.log('- priorityQueue length:', state.priorityQueue?.length);
  console.log('- topicBank length:', state.topicBank?.length);
  console.log('- identityMap length:', state.identityMap?.length);
  console.log('- researchPacks length:', state.researchPacks?.length);
  console.log('- decisionHistory length:', state.decisionHistory?.length);
  console.log('- kpiSummary:', state.kpiSummary);
}

test().catch(console.error);
