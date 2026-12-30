async function main() {
  const r = await fetch('https://rancangloka-staging.chandrajoyko.workers.dev/');
  const t = await r.text();
  console.log('Staging Homepage length:', t.length);
  const re = /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;
  let m;
  let count = 0;
  while ((m = re.exec(t)) !== null) {
    count++;
    console.log(`[${count}] ${m[1]}`);
  }
}
main().catch(console.error);
