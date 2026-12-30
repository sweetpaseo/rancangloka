import { createAdminSessionToken } from '../src/lib/auth.ts';

const slug = 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah';
const approvalUrl = `http://127.0.0.1:4321/admin/preview/${slug}`;
const readerUrl = `http://127.0.0.1:4321/admin/preview/${slug}?mode=reader`;

const token = await createAdminSessionToken();

console.log('--- TESTING APPROVAL MODE (URL: /admin/preview/' + slug + ') ---');
const resApproval = await fetch(approvalUrl, {
  headers: {
    'Cookie': `admin_session=${token}`
  }
});
console.log('Approval Mode Status:', resApproval.status);
const htmlApproval = await resApproval.text();

const h1ApprovalMatches = htmlApproval.match(/<h1[^>]*>[\s\S]*?<\/h1>/gi) || [];
console.log('Approval Mode H1 count:', h1ApprovalMatches.length);
console.log('Approval Mode has Sticky Admin Bar:', htmlApproval.includes('sticky top-0 z-50 bg-slate-900'));
console.log('Approval Mode has CMS Admin Preview Badge:', htmlApproval.includes('CMS ADMIN PREVIEW'));
console.log('Approval Mode has Review Panel:', htmlApproval.includes('Panel Evaluasi Pemimpin Redaksi'));
console.log('Approval Mode has Switch to Reader Button:', htmlApproval.includes('id="btn-switch-reader-mode"'));
console.log('Approval Mode has Back to Approval Button (SHOULD BE FALSE):', htmlApproval.includes('id="btn-back-to-approval"'));
console.log('Approval Mode has Cover Hero:', htmlApproval.includes('art9993_cover_v2_seedream-pro.jpg'));
console.log('Approval Mode has Inline 1 SVG:', htmlApproval.includes('candidate-9993-s1-jalur-rembesan-svg.svg'));
console.log('Approval Mode has Inline 2 Macro:', htmlApproval.includes('art9993_inline_seedream-pro.jpg'));

console.log('\n--- TESTING READER MODE (URL: /admin/preview/' + slug + '?mode=reader) ---');
const resReader = await fetch(readerUrl, {
  headers: {
    'Cookie': `admin_session=${token}`
  }
});
console.log('Reader Mode Status:', resReader.status);
const htmlReader = await resReader.text();

const h1ReaderMatches = htmlReader.match(/<h1[^>]*>[\s\S]*?<\/h1>/gi) || [];
console.log('Reader Mode H1 count:', h1ReaderMatches.length);
console.log('Reader Mode has Sticky Admin Bar (SHOULD BE FALSE):', htmlReader.includes('sticky top-0 z-50 bg-slate-900'));
console.log('Reader Mode has CMS Admin Preview Badge (SHOULD BE FALSE):', htmlReader.includes('CMS ADMIN PREVIEW'));
console.log('Reader Mode has Review Panel (SHOULD BE FALSE):', htmlReader.includes('Panel Evaluasi Pemimpin Redaksi'));
console.log('Reader Mode has Modals (SHOULD BE FALSE):', htmlReader.includes('id="modal-revision"'));
console.log('Reader Mode has Switch to Reader Button (SHOULD BE FALSE):', htmlReader.includes('id="btn-switch-reader-mode"'));
console.log('Reader Mode has Back to Approval Floating Button:', htmlReader.includes('id="btn-back-to-approval"'));
console.log('Reader Mode has Cover Hero:', htmlReader.includes('art9993_cover_v2_seedream-pro.jpg'));
console.log('Reader Mode has Inline 1 SVG:', htmlReader.includes('candidate-9993-s1-jalur-rembesan-svg.svg'));
console.log('Reader Mode has Inline 2 Macro:', htmlReader.includes('art9993_inline_seedream-pro.jpg'));

// Verification assertions
const approvalPass = (
  resApproval.status === 200 &&
  h1ApprovalMatches.length === 1 &&
  htmlApproval.includes('sticky top-0 z-50 bg-slate-900') &&
  htmlApproval.includes('CMS ADMIN PREVIEW') &&
  htmlApproval.includes('Panel Evaluasi Pemimpin Redaksi') &&
  htmlApproval.includes('id="btn-switch-reader-mode"') &&
  !htmlApproval.includes('id="btn-back-to-approval"')
);

const readerPass = (
  resReader.status === 200 &&
  h1ReaderMatches.length === 1 &&
  !htmlReader.includes('sticky top-0 z-50 bg-slate-900') &&
  !htmlReader.includes('CMS ADMIN PREVIEW') &&
  !htmlReader.includes('Panel Evaluasi Pemimpin Redaksi') &&
  !htmlReader.includes('id="modal-revision"') &&
  !htmlReader.includes('id="btn-switch-reader-mode"') &&
  htmlReader.includes('id="btn-back-to-approval"')
);

const contentPass = (
  htmlApproval.includes('art9993_cover_v2_seedream-pro.jpg') &&
  htmlReader.includes('art9993_cover_v2_seedream-pro.jpg') &&
  htmlApproval.includes('candidate-9993-s1-jalur-rembesan-svg.svg') &&
  htmlReader.includes('candidate-9993-s1-jalur-rembesan-svg.svg') &&
  htmlApproval.includes('art9993_inline_seedream-pro.jpg') &&
  htmlReader.includes('art9993_inline_seedream-pro.jpg')
);

console.log('\n--- VERIFICATION RESULT ---');
console.log('APPROVAL MODE VERIFIED:', approvalPass);
console.log('READER MODE VERIFIED (ZERO ADMIN CLUTTER):', readerPass);
console.log('CONTENT & MEDIA PARITY VERIFIED:', contentPass);

if (approvalPass && readerPass && contentPass) {
  console.log('\n>>> SUCCESS: COMPLETE SSR & VISUAL SEPARATION CONFIRMED! <<<');
} else {
  console.error('\n>>> FAILED: ONE OR MORE CHECKS FAILED! <<<');
  process.exit(1);
}
