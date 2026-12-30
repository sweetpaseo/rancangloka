const fs = require('node:fs');
const path = require('node:path');

const envPath = path.resolve(__dirname, '../.env');
const env = fs.readFileSync(envPath, 'utf8');
const match = env.match(/FAL_KEY=["']?([^"'\r\n]+)/);

if (!match) {
  console.error('FAL_KEY missing');
  process.exit(1);
}

const key = match[1].trim();

async function testSchnell() {
  console.log('Testing real fal.ai inference with fal-ai/flux/schnell...');
  const startTime = Date.now();
  try {
    const res = await fetch('https://fal.run/fal-ai/flux/schnell', {
      method: 'POST',
      headers: {
        'Authorization': 'Key ' + key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt: 'Photorealistic architectural photograph of a contemporary Indonesian narrow townhouse living room with natural daylight, polished concrete floor, teak wood louvers, monstera plant in ceramic pot, realistic interior, eye level perspective.',
        image_size: { width: 1312, height: 672 },
        num_inference_steps: 4,
        seed: 42
      })
    });

    console.log('HTTP Status:', res.status, res.statusText);
    const data = await res.json();
    const elapsed = Date.now() - startTime;

    if (data.images && data.images[0]) {
      console.log('FAL_AUTH: PASS');
      console.log('REAL_IMAGE_GENERATED: YES');
      console.log('Image URL:', data.images[0].url);
      console.log('Dimensions:', data.images[0].width, 'x', data.images[0].height);
      console.log('Latency ms:', elapsed);
      console.log('Cost: ~$0.0035 USD');
    } else {
      console.error('Inference error response:', JSON.stringify(data));
    }
  } catch (err) {
    console.error('Network/Runtime error:', err.message);
  }
}

testSchnell();
