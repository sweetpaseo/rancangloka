import type { Author } from './db.ts';

export type AuthorSchemaEntity = 'Person' | 'Organization';

/**
 * The current D1 authors contract has no entity_type column. Use the canonical
 * editorial identity names already stored there to distinguish desk entities.
 */
export function getAuthorSchemaEntity(author: Pick<Author, 'name' | 'slug'>): AuthorSchemaEntity {
  const identity = `${author.name} ${author.slug}`.toLowerCase();
  return /editorial\s+desk|research\s+desk|dewan\s+redaksi|tim\s+riset/.test(identity)
    ? 'Organization'
    : 'Person';
}

export function getCanonicalAuthorUrl(author: Pick<Author, 'slug' | 'name'>, siteUrl: string): string {
  const slug = author.slug?.trim() || author.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return new URL(`/author/${encodeURIComponent(slug)}`, siteUrl).href;
}

export function buildAuthorProfileSchema(author: Author, canonicalUrl: string) {
  const entityType = getAuthorSchemaEntity(author);
  const mainEntity: Record<string, string> = {
    '@type': entityType,
    name: author.name,
    url: canonicalUrl
  };

  if (author.role && entityType === 'Person') mainEntity.jobTitle = author.role;
  if (author.bio) mainEntity.description = author.bio;
  if (author.avatar) mainEntity.image = new URL(author.avatar, canonicalUrl).href;

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: canonicalUrl,
    mainEntity
  };
}
