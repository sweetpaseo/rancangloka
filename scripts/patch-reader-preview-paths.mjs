import fs from 'node:fs';
import path from 'node:path';

const previewPath = path.resolve('public/experimental-media/art10013-reader-preview-approved.html');
let html = fs.readFileSync(previewPath, 'utf8');

// Replace /media/ with ../media/
html = html.replaceAll('src="/media/', 'src="../media/');
fs.writeFileSync(previewPath, html, 'utf8');

// Also copy to artifacts directory
const artifactPath = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/art10013-reader-preview-approved.html';
fs.writeFileSync(artifactPath, html, 'utf8');

console.log('✓ art10013-reader-preview-approved.html updated with ../media/ relative paths!');
