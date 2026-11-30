// src/middleware.ts
import { defineMiddleware } from 'astro:middleware';
import {
  createMarkdownResponse,
  getEntrySlug,
  getPublishedWriting,
  renderAboutMarkdown,
  renderHomeMarkdown,
  renderWritingMarkdown,
} from './lib/markdown-serializer';

function parseAcceptQuality(acceptHeader: string, mime: string): number {
  const entries = acceptHeader
    .toLowerCase()
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  for (const entry of entries) {
    const [type, ...params] = entry.split(';').map((s) => s.trim());
    if (type !== mime) continue;
    const qParam = params.find((p) => p.startsWith('q='));
    if (!qParam) return 1;
    const parsed = Number.parseFloat(qParam.slice(2));
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  return 0;
}

function prefersMarkdown(request: Request, url: URL): boolean {
  const formatParam = url.searchParams.get('format')?.toLowerCase();
  if (formatParam === 'md' || formatParam === 'markdown') return true;

  const accept = request.headers.get('accept') ?? '';
  if (!accept) return false;

  const htmlQ = parseAcceptQuality(accept, 'text/html');
  const mdQ = Math.max(
    parseAcceptQuality(accept, 'text/markdown'),
    parseAcceptQuality(accept, 'text/x-markdown'),
  );

  return mdQ > 0 && mdQ >= htmlQ;
}

function markdownAlternatePath(pathname: string): string | null {
  const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  if (/\.[a-z0-9]+$/i.test(normalized)) return null;
  if (normalized === '/') return '/index.md';
  if (normalized === '/about') return '/about.md';
  if (/^\/writing\/[^/]+$/.test(normalized)) return `${normalized}.md`;
  return null;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { request, url, isPrerendered } = context;

  if (isPrerendered || (request.method !== 'GET' && request.method !== 'HEAD')) {
    return next();
  }

  const normalized = url.pathname !== '/' ? url.pathname.replace(/\/+$/, '') : '/';
  const alternateMd = markdownAlternatePath(normalized);

  if (!alternateMd) {
    return next();
  }

  if (prefersMarkdown(request, url)) {
    if (normalized === '/') {
      const posts = await getPublishedWriting();
      return createMarkdownResponse(renderHomeMarkdown(posts));
    }

    if (normalized === '/about') {
      return createMarkdownResponse(renderAboutMarkdown());
    }

    const writingMatch = normalized.match(/^\/writing\/([^/]+)$/);
    if (writingMatch) {
      const posts = await getPublishedWriting();
      const post = posts.find(
        (entry) => getEntrySlug(entry).toLowerCase() === writingMatch[1].toLowerCase(),
      );
      if (post) {
        return createMarkdownResponse(renderWritingMarkdown(post));
      }
    }
  }

  const response = await next();

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('text/html')) {
    const headers = new Headers(response.headers);
    const existingVary = headers.get('vary');
    if (!existingVary) {
      headers.set('Vary', 'Accept');
    } else if (!existingVary.toLowerCase().includes('accept')) {
      headers.set('Vary', `${existingVary}, Accept`);
    }
    headers.set(
      'Link',
      `<${alternateMd}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain"`,
    );
    if (!headers.has('cache-control')) {
      headers.set('Cache-Control', 'public, max-age=0, s-maxage=3600');
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  return response;
});
