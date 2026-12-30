import fs from 'node:fs';

const env = fs.readFileSync('.env', 'utf8');
const match = env.match(/FAL_KEY=["']?([^"'\r\n]+)/);
const falKey = match[1].trim();

async function checkValidation() {
  const res = await fetch('https://fal.run/bytedance/seedream/v5/pro/edit', {
    method: 'POST',
    headers: {
      'Authorization': `Key ${falKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      prompt: "test",
      image_urls: ["https://example.com/test.jpg"],
      image_size: "invalid_size"
    })
  });
  console.log('Validation Status:', res.status);
  const data = await res.json();
  console.log('Validation Detail:', JSON.stringify(data.detail, null, 2));
}

checkValidation().catch(console.error);
