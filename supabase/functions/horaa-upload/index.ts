// מערך השיעור: כתובת העלאה חתומה לקובץ אחד. בלי התחברות, עם בדיקת שדות ומגבלת קצב.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const ORIGINS = ['https://horaa-ai-3-gh.vercel.app', 'http://127.0.0.1:4173', 'http://localhost:4173', 'http://localhost:5173'];
const MAX = 100 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin') || '';
  const cors: Record<string, string> = {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'Access-Control-Allow-Headers': 'content-type, apikey, authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (!ORIGINS.includes(origin)) return json({ error: 'origin' }, 403);

  let body: { item?: unknown; name?: unknown; size?: unknown };
  try { body = await req.json(); } catch { return json({ error: 'json' }, 400); }
  const item = String(body.item || '');
  const name = String(body.name || '');
  const size = Number(body.size);
  if (!UUID.test(item)) return json({ error: 'item' }, 400);
  if (!name || name.length > 200) return json({ error: 'name' }, 400);
  if (!Number.isFinite(size) || size <= 0) return json({ error: 'size' }, 400);
  if (size > MAX) return json({ error: 'too_large', max: MAX }, 413);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: row } = await db.from('horaa_items').select('id').eq('id', item).maybeSingle();
  if (!row) return json({ error: 'unknown_item' }, 404);
  const tick = await db.rpc('horaa_tick');
  if (tick.error) return json({ error: 'rate' }, 429);

  const m = name.toLowerCase().match(/\.([a-z0-9]{1,8})$/);
  const path = `${item}/${crypto.randomUUID()}${m ? '.' + m[1] : ''}`;
  const signed = await db.storage.from('horaa-files').createSignedUploadUrl(path);
  if (signed.error || !signed.data) return json({ error: 'sign' }, 500);
  return json({ path, token: signed.data.token });
});
