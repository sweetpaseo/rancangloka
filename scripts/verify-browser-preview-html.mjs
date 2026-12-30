import { createAdminSessionToken, ADMIN_COOKIE_NAME } from '../src/lib/auth.ts';
import http from 'node:http';

const token = await createAdminSessionToken({ env: {} });
const cookie = `${ADMIN_COOKIE_NAME}=${token}`;

const req = http.request(
  {
    hostname: '127.0.0.1',
    port: 4321,
    path: '/admin/preview/menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap',
    headers: { Cookie: cookie }
  },
  (res) => {
    let data = '';
    res.on('data', (chunk) => (data += chunk));
    res.on('end', () => {
      console.log('=== HTTP PREVIEW HTML VERIFICATION ===');
      console.log('HTTP Status:', res.statusCode);
      console.log('HTML Length:', data.length);
      console.log('Has btn-approve-text:', data.includes('id="btn-approve-text"'));
      console.log('Has btn-revision-text:', data.includes('id="btn-revision-text"'));
      console.log('Has btn-approve-media:', data.includes('btn-approve-media'));
      console.log('Has btn-revision-media:', data.includes('btn-revision-media'));
      console.log('Has btn-replace-media:', data.includes('btn-replace-media'));
      console.log('Has btn-compare-media:', data.includes('btn-compare-media'));
      console.log('Has modal-revision:', data.includes('id="modal-revision"'));
      console.log('Has modal-replace-media:', data.includes('id="modal-replace-media"'));
      console.log('Has modal-compare-media:', data.includes('id="modal-compare-media"'));
      console.log('Has initDecoupledReviewRuntime:', data.includes('initDecoupledReviewRuntime'));
      console.log('Has candidate-10000-owner-selected-cover in candidate data:', data.includes('candidate-10000-owner-selected-cover'));
      console.log('Text status label in HTML:', data.includes('Belum Ditinjau') ? 'FOUND Belum Ditinjau' : 'NOT FOUND');
      console.log('Media status label in HTML:', data.includes('Perlu Keputusan') ? 'FOUND Perlu Keputusan' : 'NOT FOUND');
      console.log('No synthetic approval in HTML:', !data.includes('Disetujui Pemimpin Redaksi') ? 'PASS (Not pre-approved)' : 'FAIL');
    });
  }
);
req.on('error', console.error);
req.end();
