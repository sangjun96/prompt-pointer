// src/lib/satteri-mermaid.ts
import { createHash } from 'node:crypto';
import { renderMermaidSVG } from 'beautiful-mermaid';

const DIAGRAM_THEME = {
  bg: '#111113',
  fg: '#FAFAFC',
  surface: '#1A1A21',
  border: '#525260',
  line: '#6E6E7E',
  accent: '#E4E4EE',
  muted: '#B8B8C6',
  font: 'Inter',
  padding: 28,
  nodeSpacing: 28,
  layerSpacing: 44,
  transparent: true,
} as const;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildDiagramId(source: string, index: number): string {
  const hash = createHash('sha256')
    .update(`${index}:${source}`)
    .digest('hex')
    .slice(0, 8);
  return `mmd-${index}-${hash}`;
}

function enhanceSvg(rawSvg: string, id: string, animate: boolean): string {
  let svg = rawSvg;

  // 1. Remove redundant external Google Fonts @import (BaseLayout already loads Inter & Pretendard)
  svg = svg.replace(/@import\s+url\([^)]*\);\s*/g, '');

  // 2. Scope embedded <style> rules to this SVG instance so inline styles never leak globally
  svg = svg.replace(/<style>([\s\S]*?)<\/style>/, (_match, css: string) => {
    const scopedCss = css
      .replace(/(^|\n)\s*text\s*\{/g, `$1  #${id} text {`)
      .replace(/(^|\n)\s*svg\s*\{/g, `$1  #${id} {`);
    return `<style>${scopedCss}</style>`;
  });

  // 3. Namespace all internal IDs (e.g. arrowhead markers) to prevent collisions across diagrams
  const ids = new Set<string>();
  for (const match of svg.matchAll(/\bid="([^"]+)"/g)) {
    ids.add(match[1]);
  }
  for (const existingId of ids) {
    const scopedId = `${id}-${existingId}`;
    const escapedId = existingId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    svg = svg.replace(new RegExp(`\\bid="${escapedId}"`, 'g'), `id="${scopedId}"`);
    svg = svg.replace(new RegExp(`url\\(#${escapedId}\\)`, 'g'), `url(#${scopedId})`);
    svg = svg.replace(new RegExp(`href="#${escapedId}"`, 'g'), `href="#${scopedId}"`);
  }

  // 4. Add scoped id and accessibility attributes to root <svg>
  svg = svg.replace(
    /<svg\b/,
    `<svg id="${id}" class="mermaid-svg" aria-hidden="true" focusable="false"`,
  );

  // 5. Soften sharp 0px corners on rectangle nodes & edge labels to match blog surfaces
  svg = svg.replace(
    /(<g class="node"[^>]*>\s*<rect\b[^>]*?)\brx="0"\s+ry="0"/g,
    '$1rx="5" ry="5"',
  );
  svg = svg.replace(
    /(<g class="edge-label"[^>]*>\s*<rect\b[^>]*?)\brx="2"\s+ry="2"/g,
    '$1rx="4" ry="4"',
  );

  // 6. Add high-contrast dual-layer animated flow overlay for solid edges, relationships & sequence messages
  if (animate) {
    svg = svg.replace(
      /<polyline\b([^>]*\bclass="(?:edge|er-relationship|class-relationship)"[^>]*)\/>/g,
      (fullMatch, attrs: string) => {
        const isDashed =
          /\bdata-style="dotted"/.test(attrs) || /\bstroke-dasharray="/.test(attrs);
        if (isDashed) {
          return fullMatch;
        }
        const pointsMatch = attrs.match(/\bpoints="([^"]+)"/);
        if (!pointsMatch) {
          return fullMatch;
        }
        const flowOverlay = `<polyline class="edge-flow" points="${pointsMatch[1]}" fill="none" stroke="var(--mermaid-flow, #38BDF8)" stroke-width="1.75" stroke-linecap="round" stroke-dasharray="14 22" />`;
        return `${fullMatch}\n${flowOverlay}`;
      },
    );

    svg = svg.replace(
      /(<g class="message"[^>]*data-line-style="solid"[^>]*>\s*)(<line\b([^>]*)\/>)/g,
      (fullMatch, prefix: string, lineTag: string, lineAttrs: string) => {
        const x1 = lineAttrs.match(/\bx1="([^"]+)"/)?.[1];
        const y1 = lineAttrs.match(/\by1="([^"]+)"/)?.[1];
        const x2 = lineAttrs.match(/\bx2="([^"]+)"/)?.[1];
        const y2 = lineAttrs.match(/\by2="([^"]+)"/)?.[1];
        if (!x1 || !y1 || !x2 || !y2) {
          return fullMatch;
        }
        const flowOverlay = `<line class="edge-flow" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--mermaid-flow, #38BDF8)" stroke-width="1.75" stroke-linecap="round" stroke-dasharray="14 22" />`;
        return `${prefix}${lineTag}\n  ${flowOverlay}`;
      },
    );
  }

  return svg;
}

export function renderMermaidFigure(source: string, meta = '', index = 0): string {
  const tokens = meta.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const isStatic = tokens.includes('static') || tokens.includes('no-animate');
  const animate = !isStatic;
  const diagramId = buildDiagramId(source, index);

  const rawSvg = renderMermaidSVG(source, DIAGRAM_THEME);
  const svg = enhanceSvg(rawSvg, diagramId, animate);
  const escapedSource = escapeHtml(source);

  const expandIcon = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false"><path d="M10 2h4v4M6 14H2v-4M14 2l-4.5 4.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  return [
    `<figure class="mermaid-diagram" data-animate="${animate ? 'flow' : 'static'}">`,
    `  <div class="mermaid-canvas">`,
    `    <button type="button" class="mermaid-expand-btn" aria-label="Expand diagram" title="크게 보기">${expandIcon}</button>`,
    `    ${svg}`,
    `  </div>`,
    `  <div class="mermaid-footer">`,
    `    <details class="mermaid-source">`,
    `      <summary class="mermaid-source-summary">Mermaid source</summary>`,
    `      <pre class="mermaid-source-code"><code class="language-mermaid">${escapedSource}</code></pre>`,
    `    </details>`,
    `  </div>`,
    `</figure>`,
  ].join('\n');
}

export function satteriMermaidPlugin() {
  return () => {
    let diagramIndex = 0;

    return {
      name: 'satteri-mermaid',
      code(node: { lang?: string | null; meta?: string | null; value?: string }) {
        if (node.lang?.toLowerCase() !== 'mermaid') return;

        const source = (node.value ?? '').trim();
        if (!source) return;

        try {
          const html = renderMermaidFigure(source, node.meta ?? '', diagramIndex);
          diagramIndex += 1;
          return {
            type: 'html' as const,
            value: html,
          };
        } catch (error) {
          console.warn(
            '[satteri-mermaid] Failed to render Mermaid diagram, falling back to code block:',
            error,
          );
          return;
        }
      },
    };
  };
}
