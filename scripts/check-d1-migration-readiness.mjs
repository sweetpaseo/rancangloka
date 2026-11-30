import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const databases = {
  production: { name: 'rancangloka_db', args: [] },
  staging: { name: 'rancangloka_staging_db', args: ['--env', 'staging'] }
};

const REMEDIATION_MIGRATIONS = [
  '0033_internal_link_engine.sql', '0034_article_publication_dna.sql',
  '0035_product_decision_engine.sql', '0036_product_review_desk.sql',
  '0037_reference_url_intake.sql', '0038_lokabridge_ingest_receipts.sql',
  '0039_lokabridge_studio_orchestrator.sql', '0040_modular_article_architecture.sql',
  '0041_staff_meetings_and_decisions.sql', '0042_unified_topic_lifecycle.sql'
];

export function collectMigrationSchemaRequirements(migrationSqlByName) {
  const tables = new Set();
  const indexes = new Set();
  const columns = new Map();
  const addColumn = (table, column) => {
    if (!columns.has(table)) columns.set(table, new Set());
    columns.get(table).add(column);
  };
  for (const migrationName of REMEDIATION_MIGRATIONS) {
    const sql = migrationSqlByName[migrationName];
    if (typeof sql !== 'string') throw new Error(`Required migration SQL unavailable: ${migrationName}`);
    for (const match of sql.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"\[]?([A-Za-z_][\w]*)[`"\]]?\s*\(/gi)) {
      const table = match[1];
      tables.add(table);
      const open = match.index + match[0].lastIndexOf('(');
      let depth = 0;
      let close = -1;
      for (let i = open; i < sql.length; i++) {
        if (sql[i] === '(') depth++;
        else if (sql[i] === ')' && --depth === 0) { close = i; break; }
      }
      if (close < 0) throw new Error(`Unclosed CREATE TABLE body in ${migrationName}:${table}`);
      const body = sql.slice(open + 1, close);
      const definitions = splitSqlDefinitions(body);
      for (const definition of definitions) {
        const columnMatch = definition.trim().match(/^[`"\[]?([A-Za-z_][\w]*)[`"\]]?\s+/);
        if (columnMatch && !/^(CONSTRAINT|PRIMARY|UNIQUE|CHECK|FOREIGN)$/i.test(columnMatch[1])) {
          addColumn(table, columnMatch[1]);
        }
      }
    }
    for (const match of sql.matchAll(/CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"\[]?([A-Za-z_][\w]*)[`"\]]?/gi)) indexes.add(match[1]);
    for (const match of sql.matchAll(/ALTER\s+TABLE\s+[`"\[]?([A-Za-z_][\w]*)[`"\]]?\s+ADD\s+COLUMN\s+[`"\[]?([A-Za-z_][\w]*)/gi)) {
      addColumn(match[1], match[2]);
    }
  }
  return { tables: [...tables], indexes: [...indexes], columns: Object.fromEntries([...columns].map(([table, names]) => [table, [...names]])) };
}

function tableColumnsFromSql(sql) {
  if (!sql) return [];
  const open = sql.indexOf('(');
  if (open < 0) return [];
  let depth = 0;
  let close = -1;
  for (let i = open; i < sql.length; i++) {
    if (sql[i] === '(') depth++;
    else if (sql[i] === ')' && --depth === 0) { close = i; break; }
  }
  if (close < 0) return [];
  return splitSqlDefinitions(sql.slice(open + 1, close)).flatMap((definition) => {
    const match = definition.trim().match(/^[`"\[]?([A-Za-z_][\w]*)[`"\]]?\s+/);
    return match && !/^(CONSTRAINT|PRIMARY|UNIQUE|CHECK|FOREIGN)$/i.test(match[1]) ? [match[1]] : [];
  });
}

function splitSqlDefinitions(input) {
  const definitions = [];
  let current = '';
  let depth = 0;
  let quote = null;
  let lineComment = false;
  let blockComment = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];
    if (lineComment) {
      if (ch === '\n') { lineComment = false; current += ch; }
      continue;
    }
    if (blockComment) {
      if (ch === '*' && next === '/') { blockComment = false; i++; }
      continue;
    }
    if (quote) {
      current += ch;
      if (ch === quote) {
        if (next === quote) { current += next; i++; }
        else quote = null;
      }
      continue;
    }
    if (ch === '-' && next === '-') { lineComment = true; i++; continue; }
    if (ch === '/' && next === '*') { blockComment = true; i++; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; current += ch; continue; }
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { definitions.push(current); current = ''; }
    else current += ch;
  }
  if (current.trim()) definitions.push(current);
  return definitions;
}

export function assessSchemaCompatibility(records, requirements) {
  const objects = new Set(records.map((r) => `${r.kind}:${r.name}`));
  const columns = new Set(records.filter((r) => r.kind === 'table').flatMap((r) =>
    tableColumnsFromSql(r.sql).map((column) => `${r.name}.${column}`)));
  const missingTables = requirements.tables.filter((name) => !objects.has(`table:${name}`));
  const missingIndexes = requirements.indexes.filter((name) => !objects.has(`index:${name}`));
  const missingColumns = Object.entries(requirements.columns).flatMap(([table, names]) =>
    names.filter((name) => !columns.has(`${table}.${name}`)).map((name) => `${table}.${name}`));
  if (missingTables.length || missingIndexes.length || missingColumns.length) {
    throw new Error(`Schema incompatible; missing tables=${missingTables.join(',') || '-'} indexes=${missingIndexes.join(',') || '-'} columns=${missingColumns.join(',') || '-'}`);
  }
  return true;
}

function readSchemaRecords(rawOutput) {
  const start = rawOutput.indexOf('[');
  const end = rawOutput.lastIndexOf(']');
  if (start < 0 || end < start) throw new Error('Cannot parse Wrangler D1 schema query JSON.');
  const parsed = JSON.parse(rawOutput.slice(start, end + 1));
  const results = Array.isArray(parsed) ? parsed.flatMap((item) => item?.results || []) : [];
  if (!results.length) throw new Error('D1 schema query returned no introspection records.');
  return results;
}

export function parsePendingMigrationNames(output) {
  const marker = 'Migrations to be applied:';
  const start = output.indexOf(marker);
  if (start < 0) {
    if (/no migrations? (to be applied|to apply|pending)|database is up to date/i.test(output)) return [];
    throw new Error('Cannot determine D1 migration status from Wrangler output.');
  }
  const names = output.slice(start).match(/\b\d{4}_[a-z0-9_]+\.sql\b/g) || [];
  if (!names.length && !/no migrations? (to be applied|to apply|pending)/i.test(output.slice(start))) {
    throw new Error('Wrangler reported a pending-migrations section that could not be parsed.');
  }
  return [...new Set(names)];
}

export function assessMigrationReadiness(output, exitCode = 0) {
  if (exitCode !== 0) throw new Error(`Wrangler migration history query failed (exit ${exitCode}).`);
  const pending = parsePendingMigrationNames(output);
  if (pending.length) throw new Error(`D1 schema is behind; pending migrations: ${pending.join(', ')}`);
  return true;
}

function selfTest() {
  const pendingOutput = `Migrations to be applied:\n│ 0042_unified_topic_lifecycle.sql │`;
  if (parsePendingMigrationNames(pendingOutput)[0] !== '0042_unified_topic_lifecycle.sql') {
    throw new Error('Pending-migration parser self-test failed.');
  }
  let blocked = false;
  try { assessMigrationReadiness(pendingOutput); } catch { blocked = true; }
  if (!blocked) throw new Error('Pending migration did not block deployment.');
  if (!assessMigrationReadiness('No migrations to be applied.')) {
    throw new Error('Clean migration history self-test failed.');
  }
  let unavailable = false;
  try { assessMigrationReadiness('', 1); } catch { unavailable = true; }
  if (!unavailable) throw new Error('Unavailable migration history did not fail closed.');
  const requirements = { tables: ['editorial_topics'], indexes: ['idx_topic'], columns: { articles: ['topic_id'] } };
  const completeSchema = [
    { kind: 'table', name: 'editorial_topics', sql: 'CREATE TABLE editorial_topics (topic_id TEXT)' },
    { kind: 'index', name: 'idx_topic', sql: 'CREATE INDEX idx_topic ON editorial_topics(topic_id)' },
    { kind: 'table', name: 'articles', sql: 'CREATE TABLE articles (id INTEGER, topic_id TEXT)' }
  ];
  assessSchemaCompatibility(completeSchema, requirements);
  let schemaDriftBlocked = false;
  try { assessSchemaCompatibility([
    completeSchema[0], completeSchema[1], { kind: 'table', name: 'articles', sql: 'CREATE TABLE articles (id INTEGER)' }
  ], requirements); } catch { schemaDriftBlocked = true; }
  if (!schemaDriftBlocked) throw new Error('Schema drift passed readiness self-test.');
  console.log('MIGRATION_READINESS_SELF_TEST=PASS');
}

const target = process.argv[2] || 'production';
if (target === '--self-test') {
  selfTest();
} else {
  const database = databases[target];
  if (!database) {
    console.error('Usage: node scripts/check-d1-migration-readiness.mjs [production|staging|--self-test]');
    process.exit(2);
  }
  const wranglerEntry = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  if (!fs.existsSync(wranglerEntry)) {
    console.error('D1 readiness blocked: installed Wrangler CLI not found.');
    process.exit(1);
  }
  const result = spawnSync(process.execPath, [
    wranglerEntry, 'd1', 'migrations', 'list', database.name,
    ...database.args, '--remote', '--config', path.join(root, 'wrangler.toml')
  ], { cwd: root, encoding: 'utf8', windowsHide: true });
  if (result.error) {
    console.error(`D1 readiness blocked: ${result.error.message}`);
    process.exit(1);
  }
  try {
    assessMigrationReadiness(`${result.stdout || ''}\n${result.stderr || ''}`, result.status ?? 1);
  } catch (err) {
    console.error(`D1 readiness blocked (${target}): ${err.message}`);
    process.exit(1);
  }
  const migrationSqlByName = Object.fromEntries(REMEDIATION_MIGRATIONS.map((name) => [
    name, fs.readFileSync(path.join(root, 'db', 'migrations', name), 'utf8')
  ]));
  const requirements = collectMigrationSchemaRequirements(migrationSqlByName);
  const introspection = "SELECT type AS kind, name, sql FROM sqlite_master WHERE type IN ('table','index') AND name NOT LIKE 'sqlite_%'";
  const schemaResult = spawnSync(process.execPath, [
    wranglerEntry, 'd1', 'execute', database.name, ...database.args,
    '--remote', '--json', '--command', introspection, '--config', path.join(root, 'wrangler.toml')
  ], { cwd: root, encoding: 'utf8', windowsHide: true });
  if (schemaResult.error || schemaResult.status !== 0) {
    console.error(`D1 schema readiness blocked (${target}): ${schemaResult.error?.message || `Wrangler exit ${schemaResult.status}`}`);
    process.exit(1);
  }
  try {
    const records = readSchemaRecords(`${schemaResult.stdout || ''}\n${schemaResult.stderr || ''}`);
    assessSchemaCompatibility(records, requirements);
  } catch (err) {
    console.error(`D1 schema readiness blocked (${target}): ${err.message}`);
    process.exit(1);
  }
  console.log(`D1 migration and schema readiness PASS (${target}); ledger complete and 0033–0042 objects/columns compatible.`);
}
