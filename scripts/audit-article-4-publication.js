import fs from 'node:fs';
import { execSync } from 'node:child_process';

const sql = `
SELECT a.id, a.slug, a.status, a.content_hash, a.published_at, a.featured_image, a.image_alt,
       (SELECT COUNT(*) FROM article_media WHERE article_id = a.id AND is_active = 1) as active_media_count,
       (SELECT asset_id FROM article_media WHERE article_id = a.id AND role = 'featured') as featured_asset,
       (SELECT COUNT(*) FROM article_media WHERE article_id = a.id AND role = 'inline') as inline_media_count,
       ae.approval_status, ae.approved_content_hash, ae.approved_asset_id,
       apr.overall_status as readiness_status, apr.is_ready as readiness_is_ready,
       ape.execution_id, ape.execution_status, ape.actual_published_at,
       per.receipt_id, per.outcome as receipt_outcome, per.canonical_url
FROM articles a
LEFT JOIN article_editorial_approvals ae ON a.id = ae.article_id
LEFT JOIN article_publication_readiness apr ON a.id = apr.article_id
LEFT JOIN article_publication_executions ape ON a.id = ape.article_id AND ape.execution_status = 'PUBLISHED'
LEFT JOIN publication_execution_receipts per ON a.id = per.article_id AND per.outcome = 'SUCCESS'
WHERE a.id = 4;
`;

const singleLineSql = sql.replace(/\s+/g, ' ').trim();
const cmd = `npx wrangler d1 execute rancangloka_db --remote --json --command "${singleLineSql.replace(/"/g, '\\"')}"`;
const out = execSync(cmd, { encoding: 'utf8' });
const jsonStart = out.indexOf('[');
const jsonStr = out.slice(jsonStart);
const parsed = JSON.parse(jsonStr);
console.log('AUDIT RESULT:', JSON.stringify(parsed[0]?.results[0], null, 2));
