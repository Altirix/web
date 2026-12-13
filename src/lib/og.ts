// Link preview images (Open Graph), drawn at build time: satori lays the card out as SVG and
// resvg (WebAssembly, so no native binaries in the Nix build) turns it into a PNG.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import satori from 'satori';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { site } from '../config/site';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

// The light values of src/styles/tokens.css. A PNG cannot read CSS variables.
const C = {
  bg: '#fafaf8',
  surface: '#ffffff',
  border: '#ebe9e4',
  text: '#26252b',
  muted: '#66646e',
  accent: '#7a68a6',
  accentText: '#6b5a9e',
  accentSoft: '#f5f3f9',
  heat: ['#f0eee9', '#ddd5ee', '#b9aadb', '#8f7cc0', '#5d4c91'],
};

export interface OgCard {
  /** Small caps label above the title, for example BLOG. */
  eyebrow: string;
  title: string;
  description: string;
  /** Optional screenshot under public/, shown on the right (project cards). */
  image?: { path: string; width: number; height: number };
}

const require = createRequire(import.meta.url);
/** The mono family, as named in src/styles/fonts.css. */
const MONO = 'Maple Mono Normal';
const file = (path: string) => readFile(require.resolve(path));
/** A file in this repo. The build runs from the repo root; the bundled module's own URL moves. */
const local = (path: string) => readFile(join(process.cwd(), path));

type Font = Parameters<typeof satori>[1]['fonts'][number];
let ready: Promise<Font[]> | undefined;

/** Load the fonts and the WebAssembly module once per build. satori reads WOFF, not WOFF2. */
function setup(): Promise<Font[]> {
  ready ??= (async () => {
    await initWasm(await file('@resvg/resvg-wasm/index_bg.wasm'));
    const font = async (
      name: string,
      data: Promise<Buffer>,
      weight: Font['weight'],
    ): Promise<Font> => ({
      name,
      data: await data,
      weight,
      style: 'normal',
    });
    return Promise.all([
      font(MONO, local('src/assets/fonts/maple-mono-normal-400.woff'), 400),
      font(MONO, local('src/assets/fonts/maple-mono-normal-500.woff'), 500),
      font('Inter', file('@fontsource/inter/files/inter-latin-400-normal.woff'), 400),
      font('Inter', file('@fontsource/inter/files/inter-latin-600-normal.woff'), 600),
    ]);
  })();
  return ready;
}

type Node = { type: string; props: Record<string, unknown> };
const el = (
  type: string,
  style: Record<string, unknown>,
  ...children: (Node | string)[]
): Node => ({
  type,
  props: { style, children: children.length === 1 ? children[0] : children },
});

/** A decorative strip of heatmap squares, in the site's purple scale. */
function strip(): Node {
  const levels = [0, 1, 0, 2, 1, 3, 0, 2, 4, 1, 0, 3, 2, 0, 1, 4, 2, 0];
  return el(
    'div',
    { display: 'flex', gap: 8 },
    ...levels.map((l) =>
      el('div', { width: 22, height: 22, borderRadius: 6, background: C.heat[l] }),
    ),
  );
}

export async function renderOg(card: OgCard): Promise<Uint8Array> {
  const fonts = await setup();
  const host = new URL(site.url).host;
  const titleSize = card.title.length > 48 ? 56 : card.title.length > 28 ? 68 : 84;

  const tree = el(
    'div',
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: 64,
      boxSizing: 'border-box',
      background: C.bg,
      color: C.text,
      fontFamily: 'Inter',
    },
    el(
      'div',
      { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
      el(
        'div',
        {
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          fontFamily: MONO,
          fontWeight: 500,
          fontSize: 30,
        },
        el('div', { width: 16, height: 16, borderRadius: 8, background: C.accent }),
        site.name,
      ),
      el(
        'div',
        {
          display: 'flex',
          padding: '10px 22px',
          borderRadius: 30,
          border: `2px solid ${C.border}`,
          background: C.surface,
          color: C.muted,
          fontFamily: MONO,
          fontSize: 24,
        },
        host,
      ),
    ),
    el(
      'div',
      { display: 'flex', flexDirection: 'column', gap: 20, maxWidth: card.image ? 640 : 1072 },
      el(
        'div',
        {
          color: C.accentText,
          fontFamily: MONO,
          fontWeight: 500,
          fontSize: 24,
          letterSpacing: 3,
        },
        card.eyebrow.toUpperCase(),
      ),
      el(
        'div',
        { fontFamily: MONO, fontSize: titleSize, lineHeight: 1.1, maxWidth: 1040 },
        card.title,
      ),
      el(
        'div',
        { color: C.muted, fontSize: 30, lineHeight: 1.4, maxWidth: 980, display: 'flex' },
        card.description,
      ),
    ),
    strip(),
  );

  if (card.image) {
    // A tall phone screenshot shows its top in a framed window on the right edge.
    const data = await readFile(join(process.cwd(), 'public', card.image.path));
    const frameW = 360;
    const shotH = Math.round((card.image.height / card.image.width) * (frameW - 24));
    tree.props.children = [
      ...(tree.props.children as Node[]),
      el(
        'div',
        {
          position: 'absolute',
          right: 64,
          top: 150,
          width: frameW,
          height: 480,
          display: 'flex',
          padding: 12,
          borderRadius: 32,
          border: `2px solid ${C.border}`,
          background: C.accentSoft,
          overflow: 'hidden',
        },
        {
          type: 'img',
          props: {
            src: `data:image/png;base64,${data.toString('base64')}`,
            width: frameW - 24,
            height: shotH,
            style: { borderRadius: 20 },
          },
        },
      ),
    ];
  }

  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: [...fonts],
  });
  return new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } }).render().asPng();
}
