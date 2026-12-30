import type { APIRoute } from 'astro';
import { getDb } from '../../../../lib/db.ts';
import { getContentStrategyCenterState } from '../../../../lib/editorial/content-strategy-center.ts';
import { screenTopicCandidateWithD1 } from '../../../../lib/editorial/duplicate-prevention-service.ts';
import {
  registerOrUpdateEditorialTopic,
  transitionTopicLifecycle,
  recordOwnerDuplicateOverride
} from '../../../../lib/editorial/topic-registry-service.ts';
import { searchResearchRepository } from '../../../../lib/editorial/research-repository-service.ts';

export const GET: APIRoute = async ({ url, locals }) => {
  const env = (locals as any)?.runtime?.env || {};
  const db = await getDb(locals);
  const view = url.searchParams.get('view') || 'overview';
  const query = url.searchParams.get('q') || '';
  const statusFilter = url.searchParams.get('status') || '';

  try {
    if (view === 'research') {
      const packs = await searchResearchRepository(db, { query, limit: 50 });
      return new Response(JSON.stringify({ status: 'success', data: packs }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, private' }
      });
    }

    const state = await getContentStrategyCenterState(db, env);
    let topics = state.topicBank || [];
    if (statusFilter) {
      topics = topics.filter((t) => t.lifecycle_status === statusFilter);
    }
    if (query) {
      const q = query.toLowerCase();
      topics = topics.filter(
        (t) =>
          t.candidate_title.toLowerCase().includes(q) ||
          t.focus_keyword.toLowerCase().includes(q) ||
          t.topic_id.toLowerCase().includes(q) ||
          (t.topic_family || '').toLowerCase().includes(q)
      );
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        topics,
        identityMap: state.identityMap || [],
        researchPacks: state.researchPacks || [],
        decisionHistory: state.decisionHistory || [],
        inventoryFreshness: state.inventoryFreshness
      }),
      { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, private' } }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ status: 'error', message: err.message }), { status: 500 });
  }
};

export const POST: APIRoute = async ({ request, locals }) => {
  const db = await getDb(locals);
  try {
    const body = await request.json();
    const action = body.action || 'create_topic';

    if (action === 'screen_only') {
      const screening = await screenTopicCandidateWithD1(db, {
        topic_id: body.topic_id,
        title: body.title || '',
        slug: body.slug,
        focus_keyword: body.focus_keyword || '',
        search_intent: body.search_intent,
        content_angle: body.content_angle,
        category_id: body.category_id,
        topic_family: body.topic_family,
        screening_stage: 'DISCOVERY'
      });
      return new Response(JSON.stringify({ status: 'success', screening }), { status: 200 });
    }

    if (action === 'transition') {
      const res = await transitionTopicLifecycle(
        db,
        body.topic_id,
        body.next_status,
        body.actor || 'owner',
        body.reason || 'Transisi manual melalui Owner Dashboard'
      );
      return new Response(JSON.stringify({ status: res.success ? 'success' : 'error', ...res }), {
        status: res.success ? 200 : 400
      });
    }

    if (action === 'override_duplicate') {
      const res = await recordOwnerDuplicateOverride(
        db,
        body.topic_id,
        'owner',
        body.reason || 'Owner editorial exception override'
      );
      return new Response(JSON.stringify({ status: res.success ? 'success' : 'error', ...res }), {
        status: res.success ? 200 : 400
      });
    }

    // Default: create/register new topic idea
    const result = await registerOrUpdateEditorialTopic(
      db,
      {
        topic_id: body.topic_id,
        category_id: Number(body.category_id) || 4,
        subcategory: body.subcategory || null,
        topic_family: body.topic_family || null,
        candidate_title: body.candidate_title || body.title,
        canonical_slug: body.canonical_slug || body.slug,
        focus_keyword: body.focus_keyword,
        supporting_keywords: Array.isArray(body.supporting_keywords) ? body.supporting_keywords : [],
        search_intent: body.search_intent || 'Practical How-To',
        content_angle: body.content_angle || 'Panduan Praktis Rumah Tropis',
        reader_need: body.reader_need || null,
        discovery_source: body.discovery_source || 'OWNER_IDEATION',
        proposing_staff: body.proposing_staff || 'owner',
        lifecycle_status: 'DISCOVERED',
        override_duplicate_warning: Boolean(body.override_duplicate_warning),
        override_reason: body.override_reason
      },
      'owner'
    );

    return new Response(JSON.stringify({ status: result.success ? 'success' : 'blocked', ...result }), {
      status: result.success ? 200 : 409,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ status: 'error', message: err.message }), { status: 500 });
  }
};
