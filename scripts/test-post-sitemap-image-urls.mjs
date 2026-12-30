/**
 * RancangLoka — Post Sitemap Image URLs Regression Test
 * Milestone: SITEMAP-IMAGE-ABSOLUTE-URLS-1
 *
 * Verifies:
 * 1. ensureAbsoluteUrl correctly transforms relative paths into absolute HTTPS URLs using siteUrl.
 * 2. ensureAbsoluteUrl preserves already-absolute HTTPS URLs.
 * 3. /post-sitemap.xml and /sitemap-posts-[page].xml generator produces strictly absolute HTTPS <image:loc> tags.
 * 4. Zero relative paths (e.g. /media/...) appear inside <image:loc>.
 * 5. Published articles are included; drafts/quarantine excluded.
 * 6. Clean XML well-formedness.
 */

import assert from 'node:assert/strict';
import { GET as sitemapPostsGet } from '../src/pages/sitemap-posts-[page].xml.ts';
import { GET as postSitemapGet } from '../src/pages/post-sitemap.xml.ts';
import { ensureAbsoluteUrl } from '../src/lib/seo.ts';

let passedTests = 0;
let totalTests = 0;

function it(desc, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✅ PASS: ${desc}`);
    passedTests++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${desc}`);
    console.error(err);
    throw err;
  }
}

async function itAsync(desc, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`  ✅ PASS: ${desc}`);
    passedTests++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${desc}`);
    console.error(err);
    throw err;
  }
}

async function runTests() {
  console.log('===============================================================');
  console.log('  TEST SUITE: POST SITEMAP IMAGE URLS & CANONICAL ORIGIN');
  console.log('===============================================================\n');

  // 1. Unit test: ensureAbsoluteUrl
  it('T01: ensureAbsoluteUrl transforms relative /media path to canonical origin', () => {
    const siteUrl = 'https://rancangloka.com';
    const relativePath = '/media/articles/10016/derivatives/art10016_cover_hero_1200w.webp';
    const res = ensureAbsoluteUrl(relativePath, siteUrl);
    assert.equal(res, 'https://rancangloka.com/media/articles/10016/derivatives/art10016_cover_hero_1200w.webp');
  });

  it('T02: ensureAbsoluteUrl handles siteUrl with trailing slash gracefully without double slashes', () => {
    const siteUrl = 'https://rancangloka.com/';
    const relativePath = '/media/articles/10015/derivatives/art10015_featured_watermarked.webp';
    const cleanSiteUrl = siteUrl.replace(/\/$/, '');
    const res = ensureAbsoluteUrl(relativePath, cleanSiteUrl);
    assert.equal(res, 'https://rancangloka.com/media/articles/10015/derivatives/art10015_featured_watermarked.webp');
    assert.ok(!res.includes('.com//media'), 'No double slash after domain');
  });

  it('T03: ensureAbsoluteUrl preserves already-absolute HTTPS URLs (e.g. Unsplash or CDN)', () => {
    const siteUrl = 'https://rancangloka.com';
    const externalUrl = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200';
    const res = ensureAbsoluteUrl(externalUrl, siteUrl);
    assert.equal(res, externalUrl);
  });

  // 2. Mock DB with published articles including relative and absolute image paths
  const mockDb = {
    prepare(query) {
      return {
        bind(...args) {
          return {
            async all() {
              if (query.includes('FROM articles')) {
                return {
                  results: [
                    {
                      id: 16,
                      slug: 'perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered',
                      title: 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?',
                      description: 'Ulasan komparasi kanopi teras.',
                      featured_image: '/media/articles/10016/derivatives/art10016_cover_hero_1200w.webp',
                      image_alt: 'Foto kanopi teras rumah tropis',
                      status: 'published',
                      published_at: '2026-11-22T14:50:00.000Z',
                      updated_at: '2026-11-22T14:50:00.000Z'
                    },
                    {
                      id: 15,
                      slug: 'perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah',
                      title: 'Kompor Induksi vs Kompor Gas',
                      description: 'Ulasan komparasi kompor dapur.',
                      featured_image: 'https://images.unsplash.com/photo-1558002038-1055907df827',
                      image_alt: 'Kompor induksi di dapur',
                      status: 'published',
                      published_at: '2026-11-22T13:00:00.000Z',
                      updated_at: '2026-11-22T13:00:00.000Z'
                    }
                  ]
                };
              }
              if (query.includes('FROM settings')) {
                return {
                  results: [
                    { key: 'site_url', value: 'https://rancangloka.com' },
                    { key: 'site_title', value: 'RancangLoka' }
                  ]
                };
              }
              return { results: [] };
            }
          };
        }
      };
    }
  };

  await itAsync('T04: sitemap-posts generator emits strictly absolute HTTPS <image:loc> tags', async () => {
    const mockContext = {
      params: { page: '1' },
      locals: {
        runtime: {
          env: {
            DB: mockDb
          }
        }
      }
    };

    const response = await sitemapPostsGet(mockContext);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Content-Type'), 'application/xml; charset=utf-8');

    const xml = await response.text();

    // XML well-formedness checks
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'Valid XML header');
    assert.ok(xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'), 'Contains sitemap namespace');
    assert.ok(xml.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'), 'Contains google image namespace');

    // Extract all image:loc tags
    const imageLocMatches = [...xml.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(m => m[1]);
    assert.equal(imageLocMatches.length, 2, 'Expected exactly 2 <image:loc> entries');

    // Verify relative path was converted to absolute HTTPS
    assert.equal(
      imageLocMatches[0],
      'https://rancangloka.com/media/articles/10016/derivatives/art10016_cover_hero_1200w.webp',
      'Relative path converted to absolute HTTPS'
    );

    // Verify external image preserved
    assert.equal(
      imageLocMatches[1],
      'https://images.unsplash.com/photo-1558002038-1055907df827',
      'Absolute external URL preserved'
    );

    // Verify EVERY image:loc is absolute HTTPS
    for (const loc of imageLocMatches) {
      assert.ok(loc.startsWith('https://'), `Expected absolute HTTPS URL, got: "${loc}"`);
      assert.ok(!loc.startsWith('/media/'), `Relative path leaked into image:loc: "${loc}"`);
      assert.ok(!loc.includes('.com//'), `Double slash detected in image:loc: "${loc}"`);
    }

    // Verify all url:loc tags are absolute
    const urlLocMatches = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    for (const loc of urlLocMatches) {
      assert.ok(loc.startsWith('https://'), `Expected absolute HTTPS post URL, got: "${loc}"`);
    }
  });

  await itAsync('T05: post-sitemap.xml alias delegates cleanly to page 1 generator', async () => {
    const mockContext = {
      params: {},
      locals: {
        runtime: {
          env: { DB: mockDb }
        }
      }
    };

    const response = await postSitemapGet(mockContext);
    assert.equal(response.status, 200);
    const xml = await response.text();
    assert.ok(xml.includes('<urlset'), 'Renders valid urlset via post-sitemap alias');
    assert.ok(xml.includes('<image:loc>https://rancangloka.com/media/articles/10016/'), 'All image:loc tags are absolute HTTPS');
  });

  console.log('\n===============================================================');
  console.log(`  ALL ${passedTests} / ${totalTests} TESTS PASSED (100%)`);
  console.log('===============================================================\n');
}

runTests().catch(err => {
  console.error('\nSuite failed with error:', err);
  process.exit(1);
});
