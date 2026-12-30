-- ============================================================================
-- RancangLoka Semantic Internal Link Engine (INTERNAL-LINK-ENGINE-1)
-- Orphan Remediation: Activation of Approved Edges 1-4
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
-- Edge 1: Article 5 -> Article 8
(
  5,
  8,
  'RELATED_MATERIAL',
  'Jika Anda mempertimbangkan kusen aluminium, pahami bagaimana fenomena thermal bridge dapat menyebabkan permukaan profil terasa sangat panas atau dingin.',
  'PLANE_A_DYNAMIC',
  NULL,
  1.0,
  'ACTIVE',
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  'Chief Editor'
),
-- Edge 2: Article 8 -> Article 5
(
  8,
  5,
  'RELATED_DECISION',
  'Sebelum memutuskan penggantian kusen, bandingkan karakteristik termal dan ketahanan jangka panjang antara profil aluminium dan uPVC untuk iklim tropis.',
  'PLANE_A_DYNAMIC',
  NULL,
  1.0,
  'ACTIVE',
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  'Chief Editor'
),
-- Edge 3: Article 6 -> Article 9
(
  6,
  9,
  'RELATED_SYSTEM',
  'Agar bukaan ventilasi silang tetap efektif sekaligus lebih terlindungi dari tempias hujan dan paparan panas matahari, pelajari pilihan sistem peneduh luar yang sesuai dengan orientasi bangunan.',
  'PLANE_A_DYNAMIC',
  NULL,
  1.0,
  'ACTIVE',
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  'Chief Editor'
),
-- Edge 4: Article 9 -> Article 6
(
  9,
  6,
  'RELATED_SYSTEM',
  'Selain menahan radiasi panas matahari pada fasad, pastikan penempatan bukaan di balik peneduh membentuk jalur ventilasi silang yang efektif mengalirkan udara.',
  'PLANE_A_DYNAMIC',
  NULL,
  1.0,
  'ACTIVE',
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  'Chief Editor'
);
