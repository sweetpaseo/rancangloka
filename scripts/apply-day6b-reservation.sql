-- Reserve TOPIC-DAY6-B on Staging D1
INSERT INTO editorial_topics (
  topic_id, canonical_topic_key, angle_key, angle_index, category_id,
  topic_family, candidate_title, canonical_slug, focus_keyword,
  supporting_keywords_json, search_intent, content_angle, seasonality,
  estimated_word_count, discovery_source, proposing_staff,
  epis_score, priority_rank, lifecycle_status, related_article_id,
  related_task_id, canonical_article_uid, environment_scope, is_test_fixture,
  decision_summary, updated_at
) VALUES (
  'TOPIC-DAY6-B', 'meredam-panas-atap-spandek', 'primary', 1, 6,
  'roof_comfort', 'Cara Meredam Panas dan Suara Berisik Hujan pada Atap Spandek: Perbandingan Aluminium Foil, Glasswool, dan Insulasi Busa PU', 'cara-meredam-panas-dan-suara-hujan-atap-spandek', 'meredam panas atap spandek',
  '["insulasi atap spandek", "peredam suara atap seng", "peredam panas atap galvalum", "glasswool atap rumah"]',
  'Practical How-To', 'Material Comparison & Decision Guide', 'RAINY_SEASON_DEFENSE',
  1400, 'MAYA_STRATEGY', 'maya',
  92.5, 1, 'RESERVED', 10036,
  'task-hermes-day6-b-10036', 'artuid_5363653692cfc978', 'staging', 0,
  'Prioritas #1 Kategori 6 Kenyamanan Rumah (STARVED). Lolos 5-Layer Duplicate Screening.', CURRENT_TIMESTAMP
) ON CONFLICT(topic_id) DO UPDATE SET
  candidate_title = excluded.candidate_title,
  focus_keyword = excluded.focus_keyword,
  lifecycle_status = 'RESERVED',
  related_article_id = 10036,
  related_task_id = 'task-hermes-day6-b-10036',
  epis_score = 92.5,
  updated_at = CURRENT_TIMESTAMP;

INSERT INTO topic_reservations (
  reservation_id, topic_id, canonical_topic_key, angle_key, task_id, production_channel, lease_owner,
  reservation_status, fencing_token, idempotency_key, lease_expires_at, created_at, updated_at
) VALUES (
  'res_mwwzcdn4_maya', 'TOPIC-DAY6-B', 'meredam-panas-atap-spandek', 'primary', 'task-hermes-day6-b-10036', 'hermes', 'content_writer_primary',
  'ACTIVE', 1, 'idemp_day6b_1795662920', datetime('now', '+120 minutes'), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);

INSERT INTO global_article_identity_map (
  canonical_article_uid, topic_id, angle_key, canonical_slug, title,
  focus_keyword, category_id, topic_family, staging_article_id,
  production_article_id, published_url, article_status, is_test_fixture,
  environment_freshness_at, sync_status, lineage_proof_json, updated_at
) VALUES (
  'artuid_5363653692cfc978', 'TOPIC-DAY6-B', 'primary', 'cara-meredam-panas-dan-suara-hujan-atap-spandek', 'Cara Meredam Panas dan Suara Berisik Hujan pada Atap Spandek: Perbandingan Aluminium Foil, Glasswool, dan Insulasi Busa PU',
  'meredam panas atap spandek', 6, 'roof_comfort', 10036,
  NULL, NULL, 'staged', 0,
  CURRENT_TIMESTAMP, 'STAGING_ONLY',
  '{"proposer":"maya","task_id":"task-hermes-day6-b-10036","allocated_article_id":10036}', CURRENT_TIMESTAMP
) ON CONFLICT(canonical_slug) DO UPDATE SET
  topic_id = excluded.topic_id,
  staging_article_id = 10036,
  article_status = 'staged',
  updated_at = CURRENT_TIMESTAMP;
