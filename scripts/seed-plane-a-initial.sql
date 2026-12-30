-- ============================================================================
-- RancangLoka Semantic Internal Link Engine V1 (INTERNAL-LINK-ENGINE-1)
-- Initial Approved Plane A Dynamic Seed for Articles A, B, C
-- Authorized by Chief Editor
-- ============================================================================

INSERT INTO article_internal_links (
  source_article_id,
  target_article_id,
  relationship_type,
  reader_reason,
  placement_plane,
  anchor_text,
  confidence_score,
  status,
  source_content_hash,
  created_at,
  reviewed_at,
  reviewed_by
) VALUES
-- Edge 1: 9 -> 8
(
  9,
  8,
  'RELATED_MATERIAL',
  'Jika Anda mempertimbangkan elemen aluminium pada sistem bukaan atau peneduh, pahami juga bagaimana material aluminium menghantarkan panas pada komponen bangunan.',
  'PLANE_A_DYNAMIC',
  NULL,
  1.0,
  'ACTIVE',
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  'Chief Editor'
),
-- Edge 2: 8 -> 9
(
  8,
  9,
  'RELATED_DECISION',
  'Sebelum mengganti kusen atau membongkar jendela, pertimbangkan apakah paparan panas dapat dikurangi lebih dahulu dengan peneduh luar yang sesuai dengan orientasi bukaan.',
  'PLANE_A_DYNAMIC',
  NULL,
  1.0,
  'ACTIVE',
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  'Chief Editor'
),
-- Edge 3: 8 -> 7
(
  8,
  7,
  'RELATED_PROBLEM',
  'Jika masalah suhu pada kusen disertai embun atau tetesan air pada kaca, lanjutkan dengan memahami hubungan suhu permukaan, kelembapan, dan kondensasi.',
  'PLANE_A_DYNAMIC',
  NULL,
  1.0,
  'ACTIVE',
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  'Chief Editor'
),
-- Edge 4: 7 -> 8
(
  7,
  8,
  'BACKGROUND_EXPLAINER',
  'Untuk memahami salah satu penyebab perbedaan suhu pada area jendela, pelajari bagaimana thermal bridge dapat terjadi pada profil kusen aluminium.',
  'PLANE_A_DYNAMIC',
  NULL,
  1.0,
  'ACTIVE',
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  'Chief Editor'
),
-- Edge 5: 7 -> 9
(
  7,
  9,
  'RELATED_SYSTEM',
  'Jika suhu permukaan kaca banyak dipengaruhi panas dari luar, lihat bagaimana peneduh eksternal dapat mengurangi radiasi sebelum mencapai bukaan.',
  'PLANE_A_DYNAMIC',
  NULL,
  1.0,
  'ACTIVE',
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  'Chief Editor'
);
