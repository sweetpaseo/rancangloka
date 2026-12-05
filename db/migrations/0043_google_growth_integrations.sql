-- Google Growth dashboard and manual UTM campaign ledger.
-- Stores only an AES-GCM encrypted Google refresh token; never OAuth tokens in plaintext.
-- Tracking campaigns create tagged URLs only; they do not publish or schedule social posts.

CREATE TABLE IF NOT EXISTS google_growth_connections (
    connection_id TEXT PRIMARY KEY,
    encrypted_refresh_token TEXT NOT NULL,
    refresh_token_nonce TEXT NOT NULL,
    encryption_key_version TEXT NOT NULL,
    scopes_json TEXT NOT NULL DEFAULT '[]',
    gsc_site_url TEXT,
    ga4_property_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS growth_campaign_links (
    campaign_id TEXT PRIMARY KEY,
    campaign_name TEXT NOT NULL,
    target_path TEXT NOT NULL,
    utm_source TEXT NOT NULL,
    utm_medium TEXT NOT NULL,
    utm_campaign TEXT NOT NULL,
    utm_content TEXT,
    created_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    CHECK (status IN ('DRAFT', 'SHARED', 'ARCHIVED'))
);

CREATE INDEX IF NOT EXISTS idx_growth_campaign_links_created
ON growth_campaign_links(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_growth_campaign_links_utm
ON growth_campaign_links(utm_source, utm_medium, utm_campaign);

CREATE TABLE IF NOT EXISTS growth_trend_observations (
    observation_id TEXT PRIMARY KEY,
    topic TEXT NOT NULL,
    region TEXT NOT NULL DEFAULT 'ID',
    interest_score INTEGER,
    trend_direction TEXT NOT NULL DEFAULT 'UNASSESSED',
    period_label TEXT NOT NULL,
    evidence_url TEXT NOT NULL,
    notes TEXT,
    captured_at TEXT NOT NULL,
    captured_by TEXT NOT NULL DEFAULT 'admin',
    CHECK (interest_score IS NULL OR (interest_score >= 0 AND interest_score <= 100)),
    CHECK (trend_direction IN ('RISING', 'STABLE', 'FALLING', 'UNASSESSED'))
);
CREATE INDEX IF NOT EXISTS idx_growth_trends_topic
ON growth_trend_observations(topic, captured_at DESC);

CREATE TABLE IF NOT EXISTS growth_keyword_ideas (
    idea_id TEXT PRIMARY KEY,
    keyword TEXT NOT NULL,
    avg_monthly_searches INTEGER,
    region TEXT NOT NULL DEFAULT 'ID',
    source TEXT NOT NULL DEFAULT 'google_ads_keyword_planner_csv',
    imported_at TEXT NOT NULL,
    imported_by TEXT NOT NULL DEFAULT 'admin',
    CHECK (avg_monthly_searches IS NULL OR avg_monthly_searches >= 0),
    CHECK (source = 'google_ads_keyword_planner_csv')
);
CREATE INDEX IF NOT EXISTS idx_growth_keyword_ideas_imported
ON growth_keyword_ideas(imported_at DESC, avg_monthly_searches DESC);
