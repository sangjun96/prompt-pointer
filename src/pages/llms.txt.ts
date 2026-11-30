// src/pages/llms.txt.ts
import type { APIRoute } from 'astro';
import { getPublishedWriting, renderLlmsTxt } from '../lib/markdown-serializer';

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = await getPublishedWriting();
  return new Response(renderLlmsTxt(posts), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
