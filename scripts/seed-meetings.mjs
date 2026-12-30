/**
 * scripts/seed-meetings.mjs
 * Seeds historical meetings using native Node ESM.
 */

import { seedHistoricalMeetingRecords } from '../src/lib/editorial/meeting-seeds.ts';
import { listMeetingRecords } from '../src/lib/editorial/meeting-manager.ts';

async function main() {
  console.log('Seeding historical meetings...');
  const res = await seedHistoricalMeetingRecords();
  console.log('Seeded count:', res.seeded);

  const all = listMeetingRecords();
  console.log('Total meetings now stored:', all.length);
  for (const m of all) {
    console.log(`- [${m.meeting_id}] ${m.title} (${m.meeting_status}, ${m.provenance})`);
  }
}

main().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
