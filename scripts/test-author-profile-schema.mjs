import assert from 'node:assert/strict';
import { resolveAuthor } from '../src/lib/authors.ts';
import { buildAuthorProfileSchema, getAuthorSchemaEntity, getCanonicalAuthorUrl } from '../src/lib/author-profile.ts';

const productionAuthors = [
  { id: 1, name: 'Dimas Prasetyo, IAI', slug: 'dimas-prasetyo', bio: '', avatar: '', role: 'Arsitek' },
  { id: 2, name: 'Clarissa Amanda', slug: 'clarissa-amanda', bio: '', avatar: '', role: 'Editor' },
  { id: 3, name: 'RancangLoka Editorial Desk', slug: 'dewan-redaksi-spasial', bio: '', avatar: '', role: 'Editorial Desk' }
];
const stagingAuthors = [
  { id: 1, name: 'Dewan Redaksi Spasial RancangLoka', slug: 'dewan-redaksi-spasial', bio: '', avatar: '', role: 'Editorial Desk' },
  { id: 2, name: 'Tim Riset Materialitas RancangLoka', slug: 'tim-riset-materialitas', bio: '', avatar: '', role: 'Research Desk' }
];

const legacyEditorial = resolveAuthor('rancangloka-editorial-desk', productionAuthors);
const canonicalEditorial = resolveAuthor('dewan-redaksi-spasial', productionAuthors);
assert.equal(legacyEditorial?.author.id, canonicalEditorial?.author.id, 'legacy and canonical editorial slugs resolve to one stored author identity');
assert.equal(getCanonicalAuthorUrl(legacyEditorial.author, 'https://rancangloka.com'), 'https://rancangloka.com/author/dewan-redaksi-spasial', 'legacy slug emits preferred canonical identity URL');

for (const author of [...productionAuthors, ...stagingAuthors]) {
  const canonicalUrl = getCanonicalAuthorUrl(author, 'https://rancangloka.com');
  const schema = buildAuthorProfileSchema(author, canonicalUrl);
  const expected = /editorial\s+desk|research\s+desk|dewan\s+redaksi|tim\s+riset/i.test(`${author.name} ${author.slug}`) ? 'Organization' : 'Person';
  assert.equal(getAuthorSchemaEntity(author), expected, `${author.slug} entity type matches stored identity`);
  assert.equal(schema['@type'], 'ProfilePage');
  assert.equal(schema.mainEntity['@type'], expected);
  assert.equal(schema.mainEntity.name, author.name);
}

assert.equal(getAuthorSchemaEntity(productionAuthors[2]), 'Organization', 'editorial desk is not emitted as Person');
assert.equal(getAuthorSchemaEntity(stagingAuthors[1]), 'Organization', 'research desk is emitted as Organization');
console.log('AUTHOR_PROFILE_SCHEMA_TESTS_PASS: 14 assertions');
