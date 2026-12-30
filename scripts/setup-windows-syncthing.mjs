/**
 * Setup Official Syncthing on Windows Laptop for Current User
 * Milestone: SECOND-BRAIN-SYNCTHING-V1
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';

const installDir = path.resolve(process.env.LOCALAPPDATA || 'C:\\Users\\Fanto\\AppData\\Local', 'Programs', 'Syncthing');
const targetExe = path.join(installDir, 'syncthing.exe');
const docsDir = path.resolve('E:/antigravity/rancangloka/rancangloka-astro/docs');
const sharedMemoryDir = path.join(docsDir, 'shared-memory');

async function installSyncthing() {
  console.log('===============================================================');
  console.log('🚀 RANCANGLOKA — SETUP SYNCTHING ON WINDOWS (USER SESSION)');
  console.log('===============================================================\n');

  fs.mkdirSync(installDir, { recursive: true });
  fs.mkdirSync(sharedMemoryDir, { recursive: true });

  if (fs.existsSync(targetExe)) {
    console.log(`1. Syncthing already installed at: ${targetExe}`);
  } else {
    console.log('1. Downloading official Syncthing v1.29.2 binary for Windows (amd64)...');
    const dlUrl = 'https://github.com/syncthing/syncthing/releases/download/v1.29.2/syncthing-windows-amd64-v1.29.2.zip';
    const tempZip = path.join(installDir, 'syncthing-dl.zip');

    execSync(`curl.exe -s -L -o "${tempZip}" "${dlUrl}"`, { stdio: 'inherit' });
    console.log(`   ✓ Downloaded zip to: ${tempZip}`);

    console.log('2. Extracting syncthing.exe...');
    // Use PowerShell Expand-Archive
    execSync(`powershell -Command "Expand-Archive -Path '${tempZip}' -DestinationPath '${installDir}\\extracted' -Force"`, {
      encoding: 'utf8'
    });

    // Find syncthing.exe in extracted folder
    const extractedDirs = fs.readdirSync(path.join(installDir, 'extracted'));
    const innerFolder = extractedDirs.find(d => d.startsWith('syncthing-windows-amd64'));
    const sourceExe = innerFolder 
      ? path.join(installDir, 'extracted', innerFolder, 'syncthing.exe')
      : path.join(installDir, 'extracted', 'syncthing.exe');

    fs.copyFileSync(sourceExe, targetExe);

    // Clean up temp
    try { fs.unlinkSync(tempZip); } catch {}
    try { fs.rmSync(path.join(installDir, 'extracted'), { recursive: true, force: true }); } catch {}

    console.log(`   ✓ Installed syncthing.exe to: ${targetExe}`);
  }

  // Verify binary execution & get version
  const versionOutput = execSync(`"${targetExe}" --version`, { encoding: 'utf8' }).trim();
  console.log(`   ✓ Version: ${versionOutput.split('\n')[0]}`);

  // 2. Setup Shared-Memory folder & .stignore
  console.log('\n3. Configuring shared-memory folder & security ignore patterns...');
  const stignoreContent = [
    '// RancangLoka Syncthing Shared Memory Security Ignore Patterns',
    '.git',
    '.git/**',
    '.env',
    '.env.*',
    '*.key',
    '*.secret',
    '*.pem',
    '*.sqlite',
    '*.sqlite-wal',
    '*.sqlite-shm',
    '*.db',
    '*.bak',
    'node_modules',
    'node_modules/**',
    'dist',
    'dist/**',
    '.wrangler',
    '.wrangler/**',
    '.tmp*',
    '~*',
    '#*#',
    '.stversions'
  ].join('\n');

  const stignorePath = path.join(sharedMemoryDir, '.stignore');
  fs.writeFileSync(stignorePath, stignoreContent, 'utf8');
  console.log(`   ✓ Created .stignore at: ${stignorePath}`);

  // Also create a welcome README in shared-memory if not present
  const sharedReadmePath = path.join(sharedMemoryDir, 'README.md');
  if (!fs.existsSync(sharedReadmePath)) {
    fs.writeFileSync(sharedReadmePath, [
      '# 🧠 RancangLoka — Shared Knowledge Memory',
      '',
      '> Ruang memori Markdown tersinkronisasi antara Windows Laptop (Obsidian/Antigravity) dan Hermes EU VPS.',
      '',
      '- **Fungsi:** Menyimpan catatan riset mendalam, ringkasan editorial, dan checkpoint operasional.',
      '- **Keamanan:** Bebas kredensial, bebas repositori .git penuh, dan diproteksi oleh versioning Syncthing.',
      '- **Terhubung:** ' + new Date().toISOString()
    ].join('\n'), 'utf8');
    console.log(`   ✓ Initialized shared memory README at: ${sharedReadmePath}`);
  }

  // 4. Generate or check Syncthing configuration & Device ID
  console.log('\n4. Generating Syncthing default configuration & checking Device ID...');
  const configDir = path.resolve(process.env.LOCALAPPDATA || 'C:\\Users\\Fanto\\AppData\\Local', 'Syncthing');
  fs.mkdirSync(configDir, { recursive: true });

  const deviceIdOutput = execSync(`"${targetExe}" --home="${configDir}" --device-id`, { encoding: 'utf8' }).trim();
  console.log(`   ✓ Windows Syncthing Device ID:`);
  console.log(`     ${deviceIdOutput}`);

  // 5. Configure User Startup (Registry HKCU:\Software\Microsoft\Windows\CurrentVersion\Run)
  console.log('\n5. Configuring user-level startup (HKCU Run key)...');
  const startupCmd = `"${targetExe}" --no-browser --no-restart --home="${configDir}" --gui-address="127.0.0.1:8384"`;
  try {
    execSync(`reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "Syncthing" /t REG_SZ /d "${startupCmd.replace(/"/g, '\\"')}" /f`, {
      encoding: 'utf8'
    });
    console.log('   ✓ Registered Syncthing in HKCU Run key for normal user startup.');
  } catch (e) {
    console.warn('   ⚠️ Could not set HKCU Run key:', e.message);
  }

  // 6. Ensure Syncthing config binds GUI strictly to 127.0.0.1:8384
  const configFile = path.join(configDir, 'config.xml');
  if (fs.existsSync(configFile)) {
    let conf = fs.readFileSync(configFile, 'utf8');
    // Ensure GUI address is 127.0.0.1:8384
    if (conf.includes('<address>') && !conf.includes('<address>127.0.0.1:8384</address>')) {
      conf = conf.replace(/<address>[^<]*<\/address>/, '<address>127.0.0.1:8384</address>');
      fs.writeFileSync(configFile, conf, 'utf8');
      console.log('   ✓ Configured GUI address strictly to localhost (127.0.0.1:8384).');
    }
  }

  // 7. Check if Syncthing process is already running, or start it in background
  console.log('\n6. Checking running Syncthing process...');
  const tasklist = execSync('tasklist', { encoding: 'utf8' });
  const isRunning = tasklist.toLowerCase().includes('syncthing.exe');

  if (isRunning) {
    console.log('   ✓ Syncthing is already RUNNING in background.');
  } else {
    console.log('   Starting Syncthing background daemon (localhost:8384, no browser)...');
    const child = spawn(targetExe, [
      '--no-browser',
      '--no-restart',
      `--home=${configDir}`,
      '--gui-address=127.0.0.1:8384'
    ], {
      detached: true,
      stdio: 'ignore'
    });
    child.unref();
    console.log(`   ✓ Spawned Syncthing process PID ${child.pid}.`);
  }

  // Give daemon 2 seconds to initialize GUI port
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);

  // Probe GUI endpoint
  try {
    const guiRes = await fetch('http://127.0.0.1:8384/');
    console.log(`   ✓ Localhost GUI probed: HTTP ${guiRes.status} OK (Bound to 127.0.0.1:8384).`);
  } catch (err) {
    console.log(`   ℹ️ GUI port warming up (${err.message}).`);
  }

  console.log('\n===============================================================');
  console.log('🎉 WINDOWS SYNCTHING SETUP COMPLETE!');
  console.log(`- Exe Path      : ${targetExe}`);
  console.log(`- Config Path   : ${configDir}`);
  console.log(`- Shared Memory : ${sharedMemoryDir}`);
  console.log(`- Device ID     : ${deviceIdOutput}`);
  console.log(`- Web GUI       : http://127.0.0.1:8384 (Localhost only)`);
  console.log('===============================================================\n');
}

installSyncthing().catch(err => {
  console.error('\nSetup failed:', err);
  process.exit(1);
});
