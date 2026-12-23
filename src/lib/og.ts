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
  bg: '#faf8f4',
  border: '#e2ded6',
  text: '#363431',
  muted: '#6a6863',
  accent: '#3f6a80',
};

export interface OgCard {
  /** A short label above the title, for example Post. */
  eyebrow: string;
  title: string;
  description: string;
  /** Optional screenshot under public/, shown on the right (project cards). */
  image?: { path: string; width: number; height: number };
}

const require = createRequire(import.meta.url);
const MONO = 'JetBrains Mono';
const file = (path: string) => readFile(require.resolve(path));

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
      font(
        MONO,
        file('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff'),
        500,
      ),
      font(
        MONO,
        file('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff'),
        700,
      ),
      font('Inter', file('@fontsource/inter/files/inter-latin-400-normal.woff'), 400),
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

export async function renderOg(card: OgCard): Promise<Uint8Array> {
  const fonts = await setup();
  const host = new URL(site.url).host;
  const titleSize = card.title.length > 48 ? 52 : card.title.length > 28 ? 64 : 80;

  const tree = el(
    'div',
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      display: 'flex',
      flexDirection: 'column',
      gap: 72,
      padding: 64,
      boxSizing: 'border-box',
      background: C.bg,
      color: C.text,
      fontFamily: 'Inter',
    },
    el(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 28,
        borderBottom: `2px solid ${C.accent}`,
        fontFamily: MONO,
      },
      el('div', { fontWeight: 700, fontSize: 32 }, site.name),
      el('div', { color: C.muted, fontWeight: 500, fontSize: 24 }, host),
    ),
    el(
      'div',
      { display: 'flex', flexDirection: 'column', gap: 20, maxWidth: card.image ? 640 : 1072 },
      el(
        'div',
        {
          color: C.accent,
          fontFamily: MONO,
          fontWeight: 500,
          fontSize: 28,
        },
        card.eyebrow,
      ),
      el(
        'div',
        {
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: titleSize,
          lineHeight: 1.15,
          maxWidth: 1072,
        },
        card.title,
      ),
      el(
        'div',
        { color: C.muted, fontSize: 30, lineHeight: 1.4, maxWidth: 980, display: 'flex' },
        card.description,
      ),
    ),
  );

  if (card.image) {
    // A tall phone screenshot shows its top in a framed window on the right edge.
    const data = await readFile(join(process.cwd(), 'public', card.image.path));
    const frameW = 360;
    const shotH = Math.round((card.image.height / card.image.width) * (frameW - 4));
    tree.props.children = [
      ...(tree.props.children as Node[]),
      el(
        'div',
        {
          position: 'absolute',
          right: 64,
          top: 176,
          width: frameW,
          height: 390,
          display: 'flex',
          borderRadius: 8,
          border: `2px solid ${C.border}`,
          overflow: 'hidden',
        },
        {
          type: 'img',
          props: {
            src: `data:image/png;base64,${data.toString('base64')}`,
            width: frameW - 4,
            height: shotH,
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
