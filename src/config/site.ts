// Site-wide settings. Placeholders are marked TODO: replace them before the first deploy.
// astro.config.ts reads `url` from here, so the domain is set in one place.

export interface NavItem {
  label: string;
  href: string;
}

export interface SiteConfig {
  /** Public origin, no trailing slash. Used for canonical links and Open Graph URLs. */
  url: string;
  /** Shown in the header and in page titles. */
  name: string;
  /** Default meta description. */
  description: string;
  /** BCP 47 language tag for <html lang>. */
  lang: string;
  /** One or two sentences at the top of the home page. */
  intro: string;
  /** The profile card on the home page. */
  profile: {
    /** Shown after "Hi, I'm" in the home page heading. */
    greetingName: string;
    handle: string;
    /** One short line under the handle. */
    role: string;
    /** A short line under the home page heading. */
    tagline: string;
  };
  nav: NavItem[];
  /** Contact links on the About page and in the footer. */
  links: { label: string; href: string }[];
  home: {
    /** How many featured projects the home page shows. */
    featuredProjects: number;
    /** How many recent posts the home page shows. */
    latestPosts: number;
    /** Weeks of history in the writing heatmap. */
    heatmapWeeks: number;
  };
  blog: {
    /** Words per minute for the reading time estimate. */
    wordsPerMinute: number;
    /** A post shows a table of contents when it has at least this many h2/h3 headings. */
    tocMinHeadings: number;
  };
}

export const site: SiteConfig = {
  url: 'https://example.com', // TODO: your domain
  name: 'Your Name', // TODO
  description: 'Projects and writing by Your Name.', // TODO
  lang: 'en-GB',
  intro:
    'Hi, I build things. This is a placeholder intro: a sentence or two about who you are and what you work on.', // TODO
  nav: [
    { label: 'Home', href: '/' },
    { label: 'Projects', href: '/projects/' },
    { label: 'Blog', href: '/blog/' },
    { label: 'About', href: '/about/' },
  ],
  profile: {
    greetingName: 'Your Name', // TODO
    handle: '@altirix',
    role: 'Builds small, private, self-hosted tools', // TODO
    tagline: 'Projects, notes and the occasional long post.', // TODO
  },
  links: [{ label: 'GitHub', href: 'https://github.com/Altirix' }],
  home: {
    featuredProjects: 3,
    latestPosts: 5,
    heatmapWeeks: 26,
  },
  blog: {
    wordsPerMinute: 220,
    tocMinHeadings: 3,
  },
};
