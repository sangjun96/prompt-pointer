// src/pages/about.md.ts
import type { APIRoute } from 'astro';
import {
  createMarkdownResponse,
  renderAboutMarkdown,
} from '../lib/markdown-serializer';

export const prerender = true;

export const GET: APIRoute = async () => {
  return createMarkdownResponse(renderAboutMarkdown());
};
