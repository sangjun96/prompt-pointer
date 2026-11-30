// src/lib/structured-data.ts
import { getEntrySlug, siteMeta, type WritingEntry } from './markdown-serializer';

export function buildHomeJsonLd(posts: WritingEntry[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: siteMeta.brand,
    url: siteMeta.siteUrl,
    description: siteMeta.description,
    author: {
      '@type': 'Person',
      name: siteMeta.author,
      email: `mailto:${siteMeta.email}`,
      url: siteMeta.siteUrl,
    },
    blogPost: posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.data.title,
      datePublished: post.data.publishedAt.replace(/\./g, '-'),
      description: post.data.summary,
      url: `${siteMeta.siteUrl}/writing/${getEntrySlug(post)}`,
    })),
  };
}

export function buildWritingJsonLd(post: WritingEntry): Record<string, unknown> {
  const slug = getEntrySlug(post);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.data.title,
    description: post.data.summary,
    datePublished: post.data.publishedAt.replace(/\./g, '-'),
    url: `${siteMeta.siteUrl}/writing/${slug}`,
    author: {
      '@type': 'Person',
      name: siteMeta.author,
      url: siteMeta.siteUrl,
    },
  };
}

export function buildAboutJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: `About — ${siteMeta.brand}`,
    url: `${siteMeta.siteUrl}/about`,
    mainEntity: {
      '@type': 'Person',
      name: siteMeta.author,
      email: `mailto:${siteMeta.email}`,
      url: siteMeta.siteUrl,
    },
  };
}
