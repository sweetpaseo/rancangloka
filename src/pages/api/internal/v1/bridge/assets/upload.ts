import type { APIRoute } from 'astro';
import { getDb } from '../../../../../../lib/db.ts';
import { authenticateDeviceRequest } from '../../../../../../lib/media/device-auth.ts';
import {
  inspectImageBinary,
  computeBufferSha256,
  generateRuntimeAssetId,
  MEDIA_TYPE_IMAGE
} from '../../../../../../lib/media/service.ts';

export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any)?.process?.env || {};
  const db = (await getDb(locals)) || env.DB || (locals as any)?.db;

  // 1. Device Authentication Guard
  const auth = await authenticateDeviceRequest(request, db, env);
  if (!auth.authenticated) {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'UNAUTHORIZED_BRIDGE_DEVICE',
        message: auth.error || 'Autentikasi kredensial perangkat LokaBridge diperlukan.'
      }),
      {
        status: auth.statusCode || 401,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  // 2. Read Request Body (Multipart FormData or Raw Binary)
  const contentType = request.headers.get('content-type') || '';
  let imageBuffer: Uint8Array;
  let visualId = 'cover_hero';
  let role = 'cover_hero';
  let altText = '';
  let caption = '';

  try {
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!file || typeof (file as any).arrayBuffer !== 'function') {
        return new Response(
          JSON.stringify({ status: 'error', code: 'FILE_MISSING', message: "Field 'file' wajib disertakan." }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      imageBuffer = new Uint8Array(await (file as any).arrayBuffer());
      visualId = (formData.get('visual_id') as string) || visualId;
      role = (formData.get('role') as string) || role;
      altText = (formData.get('alt_text') as string) || altText;
      caption = (formData.get('caption') as string) || caption;
    } else {
      imageBuffer = new Uint8Array(await request.arrayBuffer());
      visualId = request.headers.get('x-visual-id') || visualId;
      role = request.headers.get('x-role') || role;
      altText = request.headers.get('x-alt-text') || altText;
      caption = request.headers.get('x-caption') || caption;
    }
  } catch (err: any) {
    return new Response(
      JSON.stringify({ status: 'error', code: 'BODY_PARSE_ERROR', message: err.message }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (!imageBuffer || imageBuffer.length === 0) {
    return new Response(
      JSON.stringify({ status: 'error', code: 'EMPTY_FILE', message: 'Ukuran file gambar 0 bytes.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // 3. Inspect Binary & Format
  let meta: any;
  try {
    const rawArrayBuffer = imageBuffer.buffer.slice(
      imageBuffer.byteOffset,
      imageBuffer.byteOffset + imageBuffer.byteLength
    ) as ArrayBuffer;
    meta = inspectImageBinary(rawArrayBuffer);
    meta.sha256 = await computeBufferSha256(rawArrayBuffer);
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'INVALID_IMAGE_BINARY',
        message: err.message || 'File bukan format gambar yang valid (didukung: JPEG, PNG, WebP).'
      }),
      { status: 422, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // 4. Content-addressable storage key in R2
  const ext = meta.mimeType === 'image/png' ? 'png' : meta.mimeType === 'image/webp' ? 'webp' : 'jpg';
  const storageKey = `media/images/${meta.sha256}.${ext}`;
  const publicUrl = `/${storageKey}`;
  const assetId = generateRuntimeAssetId();

  // 5. Store in R2 bucket if available
  const bucket = env.MEDIA_BUCKET;
  if (bucket && typeof bucket.put === 'function') {
    try {
      await bucket.put(storageKey, imageBuffer, {
        httpMetadata: {
          contentType: meta.mimeType,
          cacheControl: 'public, max-age=31536000, immutable'
        },
        customMetadata: {
          sha256: meta.sha256,
          assetId,
          mediaType: MEDIA_TYPE_IMAGE
        }
      });
    } catch (r2Err: any) {
      console.warn('[Bridge Asset Upload] R2 upload error (falling back to public_url):', r2Err.message);
    }
  }

  // 6. Record in media_assets if DB available
  if (db) {
    try {
      await db
        .prepare(`
          INSERT OR IGNORE INTO media_assets (
            asset_id, media_type, source_type, storage_key, public_url,
            mime_type, width, height, file_size, sha256, alt_text, status,
            role, created_at
          ) VALUES (?, ?, 'lokabridge_studio', ?, ?, ?, ?, ?, ?, ?, ?, 'VALIDATED', ?, CURRENT_TIMESTAMP)
        `)
        .bind(
          assetId,
          MEDIA_TYPE_IMAGE,
          storageKey,
          publicUrl,
          meta.mimeType,
          meta.width,
          meta.height,
          imageBuffer.length,
          meta.sha256,
          altText || null,
          role
        )
        .run();
    } catch (dbErr: any) {
      console.warn('[Bridge Asset Upload] DB record warning:', dbErr.message);
    }
  }

  return new Response(
    JSON.stringify({
      status: 'success',
      asset_id: assetId,
      visual_id: visualId,
      role,
      public_url: publicUrl,
      storage_key: storageKey,
      sha256: meta.sha256,
      width: meta.width,
      height: meta.height,
      mime_type: meta.mimeType,
      file_size: imageBuffer.length
    }),
    {
      status: 201,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, private'
      }
    }
  );
};
