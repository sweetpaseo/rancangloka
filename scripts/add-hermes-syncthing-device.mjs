import http from 'node:http';

const apiKey = 'ATQUXJCcka99XeakpTcofonZe5HW7eRK';
const hermesId = 'TZPW75C-XNUPLSG-4RBUZAA-BY4VVTY-VT62NFU-5EJ7IRV-BBXX7YR-ZLXKDAZ';

async function request(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port: 8384,
      path,
      method,
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json'
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(data ? JSON.parse(data) : null);
          } catch {
            resolve(data);
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${data}`));
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function run() {
  console.log('1. Checking existing devices...');
  const currentDevices = await request('/rest/config/devices');
  const existing = currentDevices.find(d => d.deviceID === hermesId);

  if (!existing) {
    console.log('Adding Hermes EU device:', hermesId);
    const newDevice = {
      deviceID: hermesId,
      name: 'Hermes-EU',
      addresses: ['dynamic'],
      compression: 'metadata',
      certName: '',
      introducer: false,
      skipIntroductionRemovals: false,
      introducedBy: '',
      paused: false,
      allowedNetworks: [],
      autoAcceptFolders: false,
      maxSendKbps: 0,
      maxRecvKbps: 0,
      ignoredFolders: [],
      maxRequestKiB: 0,
      untrusted: false,
      remoteGUIPort: 0,
      numConnections: 0,
      group: ''
    };
    await request('/rest/config/devices', 'POST', newDevice);
    console.log('Hermes EU device added successfully.');
  } else {
    console.log('Hermes EU device is already registered.');
  }

  console.log('2. Updating folder rancangloka-shared-memory to share with Hermes EU...');
  const folder = await request('/rest/config/folders/rancangloka-shared-memory');
  const hasHermes = folder.devices && folder.devices.some(d => d.deviceID === hermesId);
  if (!hasHermes) {
    folder.devices = folder.devices || [];
    folder.devices.push({
      deviceID: hermesId,
      introducedBy: '',
      encryptionPassword: ''
    });
    await request('/rest/config/folders/rancangloka-shared-memory', 'PUT', folder);
    console.log('Folder rancangloka-shared-memory successfully shared with Hermes EU.');
  } else {
    console.log('Folder is already shared with Hermes EU.');
  }

  console.log('3. Checking device connections status...');
  const connections = await request('/rest/system/connections');
  const hermesConn = connections && connections.connections ? connections.connections[hermesId] : null;
  console.log('Hermes Connection:', hermesConn || 'No active connection yet (Pending reciprocal approval on Hermes)');

  console.log('4. Checking device discovery...');
  const discovery = await request(`/rest/system/discovery`);
  console.log('Discovery info available for devices:', Object.keys(discovery || {}));

  console.log('SUCCESS: Windows Syncthing configuration complete.');
}

run().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
