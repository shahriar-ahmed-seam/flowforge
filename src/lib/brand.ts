// ─── Brand & Media Constants ─────────────────────────────────────────────────

export const BRAND = {
  name: 'FlowForge',
  tagline: 'Code and flowchart, always in sync.',
  description:
    'A bi-directional engine that turns JavaScript into a live flowchart — and turns your edits on the canvas back into code. Two views, one source of truth.',
  repo: 'https://github.com/shahriar-ahmed-seam/flowforge',
} as const;

// Unsplash CDN hotlink (license-compliant) — attribution in the footer.
export const HERO_IMAGE =
  'https://images.unsplash.com/photo-1644088379091-d574269d422f?q=80&w=2400&auto=format&fit=crop';

export const HERO_CREDIT = {
  author: 'Conny Schneider',
  href: 'https://unsplash.com/@choys_?utm_source=flowforge&utm_medium=referral',
  platform: 'Unsplash',
  platformHref: 'https://unsplash.com/?utm_source=flowforge&utm_medium=referral',
} as const;
