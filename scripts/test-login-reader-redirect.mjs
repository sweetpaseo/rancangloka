async function run() {
  const slug = 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah';
  const readerUrl = 'http://127.0.0.1:4321/admin/preview/' + slug + '?mode=reader';
  
  // 1. Unauthenticated hit
  const unauthRes = await fetch(readerUrl, { redirect: 'manual' });
  console.log('Unauth Status:', unauthRes.status);
  const location = unauthRes.headers.get('location');
  console.log('Redirect Location:', location);
  
  // 2. Extract redirect param
  const locUrl = new URL(location, 'http://127.0.0.1:4321');
  const redirectParam = locUrl.searchParams.get('redirect');
  console.log('Extracted redirect target:', redirectParam);
  
  // 3. Post login
  const loginRes = await fetch('http://127.0.0.1:4321/admin/login?redirect=' + encodeURIComponent(redirectParam), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' })
  });
  console.log('Login Status:', loginRes.status);
  const loginData = await loginRes.json();
  console.log('Login returned redirect:', loginData.redirect);
  
  const setCookie = loginRes.headers.get('set-cookie');
  console.log('Set-Cookie present:', Boolean(setCookie));
  const cookieVal = setCookie ? setCookie.split(';')[0] : '';
  
  // 4. Fetch the target returned by login
  const authedReaderRes = await fetch('http://127.0.0.1:4321' + loginData.redirect, {
    headers: { 'Cookie': cookieVal }
  });
  const readerHtml = await authedReaderRes.text();
  console.log('Authed Reader has Review Panel:', readerHtml.includes('Panel Evaluasi Pemimpin Redaksi'));
  console.log('Authed Reader has Sticky Bar:', readerHtml.includes('sticky top-0 z-50 bg-slate-900'));
  console.log('Authed Reader has Back Pill:', readerHtml.includes('id="btn-back-to-approval"'));

  // 5. Fetch Approval Mode
  const authedApprovalRes = await fetch('http://127.0.0.1:4321/admin/preview/' + slug, {
    headers: { 'Cookie': cookieVal }
  });
  const approvalHtml = await authedApprovalRes.text();
  console.log('Authed Approval has Review Panel:', approvalHtml.includes('Panel Evaluasi Pemimpin Redaksi'));
  console.log('Authed Approval has Sticky Bar:', approvalHtml.includes('sticky top-0 z-50 bg-slate-900'));
  console.log('Authed Approval has Switch to Reader:', approvalHtml.includes('id="btn-switch-reader-mode"'));
}

run().catch(console.error);
