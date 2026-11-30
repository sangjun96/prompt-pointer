// src/pages/writing/[slug].md.ts
import type { APIRoute, GetStaticPaths } from 'astro';
import {
  createMarkdownResponse,
  getEntrySlug,
  getPublishedWriting,
  renderWritingMarkdown,
  type WritingEntry,
} from '../../lib/markdown-serializer';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getPublishedWriting();
  return posts.map((post) => ({
    params: { slug: getEntrySlug(post) },
    props: { post },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post: WritingEntry };
  return createMarkdownResponse(renderWritingMarkdown(post));
};
