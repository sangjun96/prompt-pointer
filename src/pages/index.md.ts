// src/pages/index.md.ts
import type { APIRoute } from 'astro';
import {
  createMarkdownResponse,
  getPublishedWriting,
  renderHomeMarkdown,
} from '../lib/markdown-serializer';

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = await getPublishedWriting();
  return createMarkdownResponse(renderHomeMarkdown(posts));
};
