import fs from 'node:fs';
import path from 'node:path';

async function probe() {
  const env = fs.readFileSync('.env', 'utf8');
  const match = env.match(/FAL_KEY=["']?([^"'\r\n]+)/);
  const falKey = match ? match[1].trim() : '';

  console.log('=== FAL.AI ZERO-COST CONFIGURATION PROBE ===');
  console.log('1. FAL_KEY Configured:', Boolean(falKey));

  if (!falKey) {
    console.error('FAL_KEY is missing in .env');
    return;
  }

  // Account billing
  try {
    const res = await fetch('https://api.fal.ai/v1/account/billing?expand=credits', {
      headers: { 'Authorization': `Key ${falKey}` }
    });
    console.log(`2. Billing Endpoint HTTP: ${res.status} ${res.statusText}`);
    if (res.ok) {
      const data = await res.json();
      console.log('   Credits / Balance:', data?.balance ?? data?.credits?.balance ?? 'Active');
    }
  } catch (e) {
    console.log('   Billing check error:', e.message);
  }

  // Model endpoints
  const endpoints = [
    'bytedance/seedream/v5/pro/text-to-image',
    'bytedance/seedream/v5/pro/image-to-image',
    'bytedance/seedream/v5/lite/text-to-image'
  ];

  console.log('\n3. Probing Fal.ai Seedream Model Endpoints (Read-Only):');
  for (const ep of endpoints) {
    try {
      const mRes = await fetch(`https://api.fal.ai/v1/models?endpoint_id=${encodeURIComponent(ep)}`);
      if (mRes.ok) {
        const mData = await mRes.json();
        const found = mData.models?.find(m => m.endpoint_id === ep);
        if (found) {
          console.log(`   [ACTIVE] ${ep} - Status: ${found.metadata?.status}, Type: ${found.metadata?.type || 't2i'}`);
        } else {
          console.log(`   [NOT FOUND] ${ep}`);
        }
      } else {
        console.log(`   [HTTP ${mRes.status}] ${ep}`);
      }
    } catch (e) {
      console.log(`   [ERROR] ${ep}: ${e.message}`);
    }
  }
}

probe().catch(console.error);
