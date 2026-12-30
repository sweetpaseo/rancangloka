-- ==============================================================================
-- RancangLoka — Production Featured Media Promotion for Article A
-- Target Article: jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge (ID 7)
-- Verified Asset: ast_b5cd50198632fecc2810b756 (SHA-256 b5cd50198632fecc2810b756554ce8ffe6df3129f5d828447064beee41845af4)
-- ==============================================================================

-- 1. Insert new validated media asset
INSERT INTO media_assets (
  asset_id, media_type, source_type, storage_key, public_url,
  mime_type, width, height, file_size, sha256, alt_text, status,
  role, provenance_json, created_at
) VALUES (
  'ast_b5cd50198632fecc2810b756',
  'image',
  'lokamedia_extension',
  'media/images/b5cd50198632fecc2810b756554ce8ffe6df3129f5d828447064beee41845af4.webp',
  '/media/images/b5cd50198632fecc2810b756554ce8ffe6df3129f5d828447064beee41845af4.webp',
  'image/webp',
  1315,
  660,
  197762,
  'b5cd50198632fecc2810b756554ce8ffe6df3129f5d828447064beee41845af4',
  'Kondensasi pada permukaan kaca jendela rumah dengan kusen aluminium',
  'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE',
  '{"source_job_id":"mjob_9654a1ff6c242ce49711a664","source_run_id":"run_1791380727041_abddb752","source_capture_id":"cap_1791380797371_3a595cb6","source_sha256":"cb5c343af17ef91b13e63c23a818604040512ad6a79282ffd3d1c2520c956144","derivative_sha256":"b5cd50198632fecc2810b756554ce8ffe6df3129f5d828447064beee41845af4","aspect_ratio":"1315:660","width":1315,"height":660,"mime":"image/webp"}',
  CURRENT_TIMESTAMP
);

-- 2. Deactivate previous featured media relationship for Article A
UPDATE article_media
SET is_active = 0, updated_at = CURRENT_TIMESTAMP
WHERE article_id = 7 AND slot_key = 'featured' AND is_active = 1;

-- 3. Bind new verified media asset to Article A
INSERT INTO article_media (
  article_id, asset_id, role, slot_key, is_active, sort_order, created_at, updated_at
) VALUES (
  7,
  'ast_b5cd50198632fecc2810b756',
  'featured',
  'featured',
  1,
  0,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
);

-- 4. Update Article A presentation fields
UPDATE articles
SET featured_image = '/media/images/b5cd50198632fecc2810b756554ce8ffe6df3129f5d828447064beee41845af4.webp',
    image_alt = 'Kondensasi pada permukaan kaca jendela rumah dengan kusen aluminium',
    updated_at = CURRENT_TIMESTAMP
WHERE slug = 'jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge';
