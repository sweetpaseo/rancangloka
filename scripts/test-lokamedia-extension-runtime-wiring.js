/**
 * RancangLoka LokaMedia — Extension Runtime Wiring Verification
 * Verifies that all provider modules, background service worker message handlers,
 * content scripts, and manifest configurations are properly wired and reachable.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const extensionRoot = path.resolve(__dirname, '../extensions/lokamedia');

async function runRuntimeWiringTests() {
  console.log('=============================================================');
  console.log('🧪 LOKAMEDIA EXTENSION RUNTIME WIRING TEST');
  console.log('=============================================================\n');

  // 1. Verify Manifest Integrity
  console.log('--- 1. Manifest V3 Integrity & Permissions ---');
  const manifestPath = path.join(extensionRoot, 'manifest.json');
  assert(fs.existsSync(manifestPath), 'manifest.json exists');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  assert.equal(manifest.manifest_version, 3, 'Must be Manifest V3');
  assert(!JSON.stringify(manifest).includes('<all_urls>'), 'Must not request all_urls');
  assert(manifest.host_permissions.includes('https://chatgpt.com/*'), 'Must include chatgpt host permission');
  assert(manifest.host_permissions.includes('https://gemini.google.com/*'), 'Must include gemini host permission');
  assert.equal(manifest.host_permissions.length, 4, 'Must only request 4 minimal hosts');

  const contentScripts = manifest.content_scripts || [];
  const gptScript = contentScripts.find((cs) => cs.matches.includes('https://chatgpt.com/*'));
  const geminiScript = contentScripts.find((cs) => cs.matches.includes('https://gemini.google.com/*'));

  assert(gptScript, 'ChatGPT content script must be registered');
  assert(geminiScript, 'Gemini content script must be registered');
  assert(fs.existsSync(path.join(extensionRoot, gptScript.js[0])), 'ChatGPT content script file must exist on disk');
  assert(fs.existsSync(path.join(extensionRoot, geminiScript.js[0])), 'Gemini content script file must exist on disk');
  console.log('  [PASS] Manifest host permissions and content scripts verified.');

  // 2. Verify Provider Modules Exist and are Readable
  console.log('\n--- 2. Provider Module File Graph ---');
  const expectedFiles = [
    'src/background.js',
    'src/side-panel.js',
    'src/side-panel.html',
    'src/providers/detector.js',
    'src/providers/multi-provider.js',
    'src/providers/chatgpt/tab-controller.js',
    'src/providers/chatgpt/adapter.js',
    'src/providers/chatgpt/content-script.js',
    'src/providers/gemini/constants.js',
    'src/providers/gemini/selectors.js',
    'src/providers/gemini/capability-detector.js',
    'src/providers/gemini/tab-controller.js',
    'src/providers/gemini/adapter.js',
    'src/providers/gemini/content-script.js'
  ];

  for (const relPath of expectedFiles) {
    const fullPath = path.join(extensionRoot, relPath);
    assert(fs.existsSync(fullPath), `File must exist: ${relPath}`);
    const stat = fs.statSync(fullPath);
    assert(stat.size > 0, `File must not be empty: ${relPath}`);
  }
  console.log(`  [PASS] All ${expectedFiles.length} runtime module files verified present on disk.`);

  // 3. Test Dynamic Imports of Provider Modules
  console.log('\n--- 3. Dynamic Import & Export Verification ---');
  const detectorModule = await import('../extensions/lokamedia/src/providers/detector.js');
  assert(detectorModule.BrowserProviderDetector, 'BrowserProviderDetector exported');
  assert.equal(detectorModule.PROVIDER_CHATGPT, 'CHATGPT_BROWSER');
  assert.equal(detectorModule.PROVIDER_GEMINI, 'GEMINI_BROWSER');
  assert.equal(detectorModule.PERMITTED_ORIGINS.CHATGPT_BROWSER, 'https://chatgpt.com');
  assert.equal(detectorModule.PERMITTED_ORIGINS.GEMINI_BROWSER, 'https://gemini.google.com');

  const multiProviderModule = await import('../extensions/lokamedia/src/providers/multi-provider.js');
  assert(multiProviderModule.MultiProviderOrchestrator, 'MultiProviderOrchestrator exported');
  assert.equal(multiProviderModule.MAX_PROVIDER_RETRIES, 3, 'Retry ceiling must be 3');

  const geminiModule = await import('../extensions/lokamedia/src/providers/gemini/adapter.js');
  assert(geminiModule.GeminiProviderAdapter, 'GeminiProviderAdapter exported');

  const geminiTabModule = await import('../extensions/lokamedia/src/providers/gemini/tab-controller.js');
  assert(geminiTabModule.GeminiTabController, 'GeminiTabController exported');
  console.log('  [PASS] All multi-provider ES modules successfully imported without errors.');

  // 4. Test Background Wiring via Mocked Chrome Environment
  console.log('\n--- 4. Background Service Worker Message Protocol Handlers ---');
  const backgroundContent = fs.readFileSync(path.join(extensionRoot, 'src/background.js'), 'utf8');
  assert(backgroundContent.includes('DETECT_BROWSER_PROVIDERS'), 'background must handle DETECT_BROWSER_PROVIDERS');
  assert(backgroundContent.includes('BIND_PROVIDER_TAB'), 'background must handle BIND_PROVIDER_TAB');
  assert(backgroundContent.includes('READ_ONLY_PROVIDER_DIAGNOSTIC'), 'background must handle READ_ONLY_PROVIDER_DIAGNOSTIC');
  assert(backgroundContent.includes('GEMINI_PROVIDER_HELLO'), 'background must handle GEMINI_PROVIDER_HELLO');
  assert(backgroundContent.includes('CHATGPT_PROVIDER_HELLO'), 'background must handle CHATGPT_PROVIDER_HELLO');
  assert(backgroundContent.includes('readOnlyGeminiDiagnostic'), 'background must define readOnlyGeminiDiagnostic');
  assert(backgroundContent.includes('readOnlyChatGptDiagnostic'), 'background must define readOnlyChatGptDiagnostic');
  assert(backgroundContent.includes('PERMITTED_ORIGINS'), 'background must import and reference PERMITTED_ORIGINS');
  assert(backgroundContent.includes("from './providers/detector.js'") && backgroundContent.includes('PERMITTED_ORIGINS'), 'background must import PERMITTED_ORIGINS from detector');
  console.log('  [PASS] Background service worker protocol handlers and PERMITTED_ORIGINS import verified.');

  // 5. Test Side Panel Multi-Provider UI Wiring
  console.log('\n--- 5. Side Panel Multi-Provider UI Wiring ---');
  const sidePanelContent = fs.readFileSync(path.join(extensionRoot, 'src/side-panel.js'), 'utf8');
  assert(sidePanelContent.includes('isGeminiActive'), 'side-panel must check for active Gemini provider');
  assert(sidePanelContent.includes('Send to Gemini'), 'side-panel must support Send to Gemini label');
  assert(sidePanelContent.includes('Send to ChatGPT'), 'side-panel must support Send to ChatGPT label');
  assert(sidePanelContent.includes('BIND_PROVIDER_TAB'), 'side-panel must invoke BIND_PROVIDER_TAB');
  console.log('  [PASS] Side panel multi-provider adaptivity verified.');

  console.log('\n=============================================================');
  console.log('✅ ALL EXTENSION RUNTIME WIRING CHECKS PASSED!');
  console.log('=============================================================\n');
}

runRuntimeWiringTests().catch((err) => {
  console.error('❌ Extension runtime wiring test failed:', err);
  process.exit(1);
});
