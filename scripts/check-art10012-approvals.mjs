import { execSync } from 'node:child_process';

const cmd = 'npx wrangler d1 execute rancangloka_staging_db --remote --json --command="SELECT * FROM article_editorial_approvals WHERE article_id = 11"';
const res = JSON.parse(execSync(cmd, { encoding: 'utf8' }));
console.log('Approvals for Article 11:', res[0].results);

const cmd2 = 'npx wrangler d1 execute rancangloka_staging_db --remote --json --command="SELECT id, title, content_hash FROM articles WHERE id = 11"';
const res2 = JSON.parse(execSync(cmd2, { encoding: 'utf8' }));
console.log('Article 11 info:', res2[0].results);
