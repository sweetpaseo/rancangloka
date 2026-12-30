import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { assembleModularArticle } from '../src/lib/editorial/modular/index.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const masterDir = path.resolve(rootDir, 'storage/masters/art10020');

async function main() {
  const masterSnapshotPath = path.join(masterDir, 'snapshot_10020_latest.json');
  if (!fs.existsSync(masterSnapshotPath)) {
    throw new Error('snapshot_10020_latest.json not found');
  }

  const snapshotData = JSON.parse(fs.readFileSync(masterSnapshotPath, 'utf8'));
  const components = snapshotData.components;

  const assembly = await assembleModularArticle({
    article_id: 10020,
    components
  });

  const assembledPath = path.join(masterDir, 'genuine_joko_final_assembled.md');
  fs.writeFileSync(assembledPath, assembly.assembled_md, 'utf8');

  const snapshotId = `snp_10020_l4_${assembly.assembly_hash.slice(0, 8)}`;
  const assembledMdEscaped = assembly.assembled_md.replace(/'/g, "''");
  const assembledHtmlEscaped = assembly.assembled_html.replace(/'/g, "''");
  const visualManifestEscaped = JSON.stringify(assembly.visual_manifest).replace(/'/g, "''");
  const compManifestEscaped = JSON.stringify(assembly.component_manifest).replace(/'/g, "''");
  const qaReceiptsEscaped = JSON.stringify(components.qa_receipts).replace(/'/g, "''");

  const titleEscaped = components.identity.title.replace(/'/g, "''");
  const slugEscaped = components.identity.canonical_slug.replace(/'/g, "''");
  const descEscaped = components.seo.description.replace(/'/g, "''");
  const featuredImgEscaped = components.cover_hero.public_url.replace(/'/g, "''");
  const imageAltEscaped = components.cover_hero.alt_text.replace(/'/g, "''");
  const focusKwEscaped = components.seo.primary_natural_keyword.replace(/'/g, "''");

  const sqlStatements = [
    `UPDATE articles SET title = '${titleEscaped}', slug = '${slugEscaped}', description = '${descEscaped}', content_md = '${assembledMdEscaped}', content_html = '${assembledHtmlEscaped}', content_hash = '${assembly.assembly_hash}', featured_image = '${featuredImgEscaped}', image_alt = '${imageAltEscaped}', focus_keyword = '${focusKwEscaped}', status = 'draft', manual_hold = 1, updated_at = CURRENT_TIMESTAMP WHERE id = 10020;`,
    `INSERT OR REPLACE INTO article_snapshots (snapshot_id, article_id, schema_version, snapshot_version, manifest_json, assembled_md, assembled_html, visual_manifest_json, assembly_hash, assembly_status, is_active, qa_receipts_json, created_by, created_at) VALUES ('${snapshotId}', 10020, 1, 1, '${compManifestEscaped}', '${assembledMdEscaped}', '${assembledHtmlEscaped}', '${visualManifestEscaped}', '${assembly.assembly_hash}', '${assembly.assembly_status}', 1, '${qaReceiptsEscaped}', 'joko_gpt6_luna', CURRENT_TIMESTAMP);`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:10020', '${visualManifestEscaped}');`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:perbandingan-meja-dapur-granit-marmer-quartz-rumah-tinggal', '${visualManifestEscaped}');`
  ];

  const updateSqlPath = path.join(masterDir, 'update_d1_staging.sql');
  fs.writeFileSync(updateSqlPath, sqlStatements.join('\n'), 'utf8');

  console.log('Executing D1 Staging sync...');
  execSync(`npx wrangler d1 execute DB --env staging --remote --file="${updateSqlPath}"`, {
    stdio: 'inherit',
    cwd: rootDir
  });
  console.log('✅ Remote Cloudflare D1 Staging updated successfully!');

  const token = await createReaderPreviewToken('perbandingan-meja-dapur-granit-marmer-quartz-rumah-tinggal', 10020);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-meja-dapur-granit-marmer-quartz-rumah-tinggal?preview_token=${token}`;
  console.log('Reader Preview URL:', previewUrl);
}

main().catch(err => {
  console.error('Sync failed:', err);
  process.exit(1);
});
