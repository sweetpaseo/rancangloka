import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

test('growth migration creates expected tables and constraints on SQLite/D1-compatible SQL', () => {
  const sql = readFileSync(new URL('../../db/migrations/0043_google_growth_integrations.sql', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec(sql);
  const names = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((row) => row.name);
  for (const expected of ['google_growth_connections', 'growth_campaign_links', 'growth_trend_observations', 'growth_keyword_ideas']) {
    assert.ok(names.includes(expected), 'missing ' + expected);
  }
  assert.throws(() => db.prepare("INSERT INTO growth_trend_observations (observation_id,topic,region,interest_score,trend_direction,period_label,evidence_url,captured_at) VALUES ('x','topic','ID',101,'RISING','12mo','https://trends.google.com','2026-12-03')").run());
  assert.throws(() => db.prepare("INSERT INTO growth_trend_observations (observation_id,topic,region,interest_score,trend_direction,period_label,evidence_url,captured_at) VALUES ('y','topic','ID',50,'UNKNOWN','12mo','https://trends.google.com','2026-12-03')").run());
  db.close();
});
