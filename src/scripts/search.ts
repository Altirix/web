// Search with Pagefind's JS API. The index is built after `astro build` (pnpm build:search) into
// dist/pagefind/, so search works in `astro preview` and production, not in `astro dev`.
// Results are built with DOM APIs, not innerHTML, except Pagefind's excerpt, which is its own
// escaped text with <mark> around matches.

interface PagefindResult {
  url: string;
  excerpt: string;
  meta: { title?: string };
}

interface Pagefind {
  debouncedSearch(
    query: string,
  ): Promise<{ results: { data(): Promise<PagefindResult> }[] } | null>;
}

const MAX_RESULTS = 20;

async function loadPagefind(): Promise<Pagefind> {
  const path = '/pagefind/pagefind.js';
  return (await import(/* @vite-ignore */ path)) as Pagefind;
}

function renderResult(result: PagefindResult): HTMLLIElement {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.className = 'search__title';
  link.href = result.url;
  link.textContent = result.meta.title ?? result.url;
  const excerpt = document.createElement('p');
  excerpt.className = 'search__excerpt';
  excerpt.innerHTML = result.excerpt;
  item.append(link, excerpt);
  return item;
}

export function initSearch(): void {
  const form = document.querySelector<HTMLFormElement>('[data-search]');
  const input = form?.querySelector<HTMLInputElement>('input[type="search"]');
  const status = document.querySelector<HTMLElement>('[data-search-status]');
  const list = document.querySelector<HTMLOListElement>('[data-search-results]');
  if (!form || !input || !status || !list) return;

  let pagefind: Promise<Pagefind> | undefined;

  async function run(query: string): Promise<void> {
    const trimmed = query.trim();
    const url = new URL(location.href);
    if (trimmed) url.searchParams.set('q', trimmed);
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);

    if (!trimmed) {
      list!.replaceChildren();
      status!.textContent = '';
      return;
    }
    try {
      pagefind ??= loadPagefind();
      const search = await (await pagefind).debouncedSearch(trimmed);
      if (search === null) return; // superseded by a newer keystroke
      const results = await Promise.all(search.results.slice(0, MAX_RESULTS).map((r) => r.data()));
      list!.replaceChildren(...results.map(renderResult));
      status!.textContent =
        results.length === 0
          ? 'No results.'
          : `${search.results.length} result${search.results.length === 1 ? '' : 's'}.`;
    } catch {
      pagefind = undefined;
      status!.textContent = 'Search is not available. Run a full build (pnpm build) first.';
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void run(input.value);
  });
  input.addEventListener('input', () => void run(input.value));

  const initial = new URL(location.href).searchParams.get('q');
  if (initial) {
    input.value = initial;
    void run(initial);
  }
}
