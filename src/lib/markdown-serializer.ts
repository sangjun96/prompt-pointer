// src/lib/markdown-serializer.ts
import { getCollection, type CollectionEntry } from 'astro:content';

export type WritingEntry = CollectionEntry<'writing'>;

export const siteMeta = {
  brand: 'prompt & pointer',
  author: 'Sangjun Yoon',
  email: 'sangjun.yoon96@gmail.com',
  siteUrl: 'https://promptpointer.dev',
  description: 'Personal dev blog sharing notes and experiences from building software.',
} as const;

export function getEntrySlug(entry: { id: string; slug?: string }): string {
  return (entry.slug || entry.id).replace(/\.[^/.]+$/, '');
}

export async function getPublishedWriting(): Promise<WritingEntry[]> {
  const posts = await getCollection('writing', ({ data }) => !data.draft);
  return posts.sort((a, b) => {
    const dateA = a.data.publishedAt.replace(/\./g, '-');
    const dateB = b.data.publishedAt.replace(/\./g, '-');
    return new Date(dateB).getTime() - new Date(dateA).getTime();
  });
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

export function renderHomeMarkdown(posts: WritingEntry[]): string {
  const lines: string[] = [
    `# ${siteMeta.brand}`,
    '',
    `> ${siteMeta.description}`,
    '',
    `- **Author**: ${siteMeta.author}`,
    `- **Contact**: ${siteMeta.email}`,
    `- **Website**: ${siteMeta.siteUrl}`,
    `- **About**: ${siteMeta.siteUrl}/about.md`,
    '',
    '## Writing',
    '',
  ];

  for (const post of posts) {
    const slug = getEntrySlug(post);
    const url = `${siteMeta.siteUrl}/writing/${slug}`;
    const mdUrl = `${siteMeta.siteUrl}/writing/${slug}.md`;
    lines.push(`- [${post.data.title}](${url}) (${post.data.publishedAt}) — [Markdown](${mdUrl})`);
    if (post.data.summary) {
      lines.push(`  - ${post.data.summary}`);
    }
  }

  lines.push(
    '',
    '## Machine-Readable Endpoints',
    '',
    `- LLMs Index: ${siteMeta.siteUrl}/llms.txt`,
    `- Full Context: ${siteMeta.siteUrl}/llms-full.txt`,
    `- Homepage Markdown: ${siteMeta.siteUrl}/index.md`,
    `- About Markdown: ${siteMeta.siteUrl}/about.md`,
    '- Content Negotiation: Send `Accept: text/markdown` or `?format=md` to any page URL.',
    '',
  );

  return lines.join('\n');
}

export function renderWritingMarkdown(post: WritingEntry): string {
  const slug = getEntrySlug(post);
  const lines: string[] = [
    `# ${post.data.title}`,
    '',
    `- **Author**: ${siteMeta.author}`,
    `- **Published**: ${post.data.publishedAt}`,
    `- **Canonical URL**: ${siteMeta.siteUrl}/writing/${slug}`,
  ];

  if (post.data.summary) {
    lines.push('', `> ${post.data.summary}`);
  }

  lines.push('', (post.body ?? '').trim(), '');
  return lines.join('\n');
}

export function renderAboutMarkdown(): string {
  return [
    `# About — ${siteMeta.brand}`,
    '',
    `A personal dev blog by ${siteMeta.author}.`,
    '',
    'I share notes and lessons from things I build, experiment with, and learn in software development.',
    '',
    `- **Contact**: ${siteMeta.email}`,
    `- **LLMs Index**: ${siteMeta.siteUrl}/llms.txt`,
    '',
  ].join('\n');
}

export function renderLlmsTxt(posts: WritingEntry[]): string {
  const lines: string[] = [
    `# ${siteMeta.brand}`,
    '',
    `> ${siteMeta.description}`,
    '',
    'This site supports HTTP Content Negotiation: request any page with `Accept: text/markdown` (or `?format=md`) to receive clean Markdown directly.',
    '',
    '## Core Pages',
    '',
    `- [Home](${siteMeta.siteUrl}/index.md): Site overview and list of published writing.`,
    `- [Full Site Context](${siteMeta.siteUrl}/llms-full.txt): Single-file export combining site info, About, and all published writing.`,
    `- [About](${siteMeta.siteUrl}/about.md): Short intro and contact details.`,
    '',
    '## Writing',
    '',
    ...posts.map(
      (post) =>
        `- [${post.data.title}](${siteMeta.siteUrl}/writing/${getEntrySlug(post)}.md): ${post.data.summary ?? post.data.publishedAt}`,
    ),
    '',
  ];

  return lines.join('\n');
}

export function renderLlmsFullTxt(posts: WritingEntry[]): string {
  const sections: string[] = [
    renderHomeMarkdown(posts).trim(),
    '---',
    renderAboutMarkdown().trim(),
    '---',
    '# Published Writing (Full Text)',
    ...posts.map((post) => renderWritingMarkdown(post).trim()),
  ];

  return sections.join('\n\n') + '\n';
}

export function createMarkdownResponse(
  markdown: string,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(markdown, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'X-Markdown-Tokens': String(estimateTokens(markdown)),
      Vary: 'Accept',
      Link: '</llms.txt>; rel="describedby"; type="text/plain"',
      'Cache-Control': 'public, max-age=0, s-maxage=3600',
      ...extraHeaders,
    },
  });
}
