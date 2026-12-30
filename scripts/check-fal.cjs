const fs = require('fs');
console.log('ENV FAL_KEY exists:', !!process.env.FAL_KEY);
if (fs.existsSync('.env')) {
  const content = fs.readFileSync('.env', 'utf8');
  console.log('.env contains FAL_KEY:', content.includes('FAL_KEY'));
} else {
  console.log('No .env file found');
}
