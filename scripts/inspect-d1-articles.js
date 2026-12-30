import { getDb } from '../src/lib/db.ts';

async function main() {
  const db = await getDb();
  if (db && typeof db.prepare === 'function') {
    const { results } = await db.prepare("SELECT id, slug, status, featured_image, image_alt FROM articles").all();
    console.log('D1 articles count:', results ? results.length : 0);
    console.log('D1 articles:', results);
  } else {
    console.log('No D1 db instance available directly via getDb()');
  }
}

main().catch(console.error);
