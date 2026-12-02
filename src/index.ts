// Every Color bot (colors.bsky.social) — Cloudflare Worker on a cron trigger.
// Logs in fresh on every run, so there's no long-lived session to go stale.
import { generateRandomColor, getColorName } from './color';
import { solidColorPng } from './png';

export interface Env {
  BSKY_USERNAME: string;
  BSKY_PASSWORD: string; // use an app password
  BSKY_SERVICE?: string;
}

async function xrpc<T>(
  service: string,
  method: string,
  init: { body: BodyInit; contentType: string; token?: string },
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': init.contentType };
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  const res = await fetch(`${service}/xrpc/${method}`, { method: 'POST', headers, body: init.body });
  if (!res.ok) throw new Error(`${method} failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

export async function postColor(env: Env): Promise<string> {
  const service = env.BSKY_SERVICE || 'https://bsky.social';

  const session = await xrpc<{ accessJwt: string; did: string }>(service, 'com.atproto.server.createSession', {
    contentType: 'application/json',
    body: JSON.stringify({ identifier: env.BSKY_USERNAME, password: env.BSKY_PASSWORD }),
  });

  const color = generateRandomColor();
  const [colorName, png] = await Promise.all([getColorName(color), solidColorPng(color)]);
  console.log(color, '->', colorName);

  const { blob } = await xrpc<{ blob: unknown }>(service, 'com.atproto.repo.uploadBlob', {
    contentType: 'image/png',
    token: session.accessJwt,
    body: png,
  });

  const text = color.toUpperCase();
  const result = await xrpc<{ uri: string }>(service, 'com.atproto.repo.createRecord', {
    contentType: 'application/json',
    token: session.accessJwt,
    body: JSON.stringify({
      repo: session.did,
      collection: 'app.bsky.feed.post',
      record: {
        $type: 'app.bsky.feed.post',
        text,
        createdAt: new Date().toISOString(),
        embed: {
          $type: 'app.bsky.embed.images',
          images: [
            {
              image: blob,
              alt: `a square filled in with ${colorName} color ${color}.`,
              aspectRatio: { width: 100, height: 100 },
            },
          ],
        },
      },
    }),
  });
  return result.uri;
}

export default {
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(postColor(env).then((uri) => console.log('posted', uri)));
  },
} satisfies ExportedHandler<Env>;
