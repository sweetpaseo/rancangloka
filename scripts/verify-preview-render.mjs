import crypto from 'node:crypto';
import http from 'node:http';

function base64UrlEncode(str) {
  return Buffer.from(str).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const secret = 'rancangloka-default-dev-secret-change-in-production-32bytes-min';
const now = Math.floor(Date.now() / 1000);
const payload = {
  v: 1,
  sid: crypto.randomBytes(24).toString('hex'),
  iat: now,
  exp: now + 3600 * 24
};

const payloadB64 = base64UrlEncode(JSON.stringify(payload));
const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const token = payloadB64 + '.' + sig;

http.get('http://127.0.0.1:4321/admin/preview/menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap', {
  headers: { 'Cookie': 'admin_session=' + token }
}, (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => {
    console.log('HTTP Status:', res.statusCode);
    const hasTakeawaysBox = body.includes('Key Takeaways') || body.includes('Poin Kunci');
    console.log('Has Key Takeaways Box?:', hasTakeawaysBox);

    const takeawaySnippets = [
      'Ruang tengah lebih mudah mendapat udara segar',
      'Inner court, void tangga, dan sekat bernapas',
      'SNI 6572-2:2024 Pasal 6.5.1 menetapkan luas efektif ventilasi',
      'Jangan membobok dinding yang mungkin menopang beban'
    ];
    takeawaySnippets.forEach(t => {
      console.log('  Takeaway contains "' + t.slice(0, 35) + '...":', body.includes(t));
    });

    console.log('Author avatar is internal SVG?:', body.includes('/media/editorial/rancangloka-editorial-desk.svg'));
    console.log('Author section has Unsplash?:', body.includes('images.unsplash.com/photo-1534528741775-53994a69daeb'));
    console.log('Has table wrapper?:', body.includes('article-table-wrapper'));
    console.log('Has FAQ section?:', body.includes('Mengapa ruang tengah rumah lebar 5–6 meter'));
    console.log('Has Final Hash in HTML?:', body.includes('511b568bd310760ea708f4c4b1d4e279ea0b09a56b1945f58afe8c3275e4f380'));
    console.log('Has Approve button bound to Article 10000?:', body.includes('id="btn-explicit-approve"') && body.includes('data-article-id="10000"'));

    http.get('http://127.0.0.1:4321/admin/preview/menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap?candidate=d1', {
      headers: { 'Cookie': 'admin_session=' + token }
    }, (resD1) => {
      let bodyD1 = '';
      resD1.on('data', chunk => bodyD1 += chunk);
      resD1.on('end', () => {
        console.log('Direct D1 (?candidate=d1) HTTP Status:', resD1.statusCode);
        console.log('Direct D1 has Final Hash?:', bodyD1.includes('511b568bd310760ea708f4c4b1d4e279ea0b09a56b1945f58afe8c3275e4f380'));
        console.log('Direct D1 has Key Takeaways?:', bodyD1.includes('Ruang tengah lebih mudah mendapat udara segar'));
      });
    });
  });
});
