// src/pages/llms-full.txt.ts
import type { APIRoute } from 'astro';
import { getPublishedWriting, renderLlmsFullTxt } from '../lib/markdown-serializer';

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = await getPublishedWriting();
  return new Response(renderLlmsFullTxt(posts), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
