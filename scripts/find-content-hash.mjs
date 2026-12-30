import fs from 'node:fs';
import path from 'node:path';

function walk(dir) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) {
      if (f !== 'node_modules' && f !== '.git') walk(full);
    } else if (f.endsWith('.ts') || f.endsWith('.js') || f.endsWith('.mjs')) {
      const content = fs.readFileSync(full, 'utf8');
      if (content.includes('content_hash') && (content.includes('crypto') || content.includes('sha256') || content.includes('digest'))) {
        console.log('Match:', full);
      }
    }
  }
}

walk('src');
walk('scripts');
