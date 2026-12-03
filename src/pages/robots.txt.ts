// src/pages/robots.txt.ts
import type { APIRoute } from 'astro';
import { siteMeta } from '../lib/markdown-serializer';

export const prerender = true;

const robotsTxt = `# prompt & pointer — LLM-Readable Policy
# LLMs Index: ${siteMeta.siteUrl}/llms.txt
# Full Context: ${siteMeta.siteUrl}/llms-full.txt
# Markdown Negotiation: Send "Accept: text/markdown" to any page URL.

User-agent: *
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Claude-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /
`;

export const GET: APIRoute = () =>
  new Response(robotsTxt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
