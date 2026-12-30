import fs from 'node:fs';

const env = fs.readFileSync('.env', 'utf8');
const match = env.match(/FAL_KEY=["']?([^"'\r\n]+)/);
const falKey = match[1].trim();

async function checkT2IValidation() {
  const res = await fetch('https://fal.run/bytedance/seedream/v5/pro/text-to-image', {
    method: 'POST',
    headers: {
      'Authorization': `Key ${falKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      prompt: "test",
      image_size: "invalid_size"
    })
  });
  console.log('T2I Validation Status:', res.status);
  const data = await res.json();
  console.log('T2I Validation Detail:', JSON.stringify(data.detail, null, 2));
}

checkT2IValidation().catch(console.error);
