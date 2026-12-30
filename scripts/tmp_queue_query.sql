
SELECT id, slug, title, status, manual_hold, visual_manifest, featured_image, image_alt, focus_keyword, qa_score, qa_status, created_at, updated_at 
FROM articles 
ORDER BY id DESC 
LIMIT 10;
