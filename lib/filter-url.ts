// lib/filter-url.ts

/**
 * The address of a filter button on a category or brand page.
 * Keeps the other filters, sets this one, and works as a toggle:
 * the button of the filter that is already on switches it off.
 */
export function buildFilterHref(
  basePath: string,
  current: Readonly<Record<string, string | undefined>>,
  key: string,
  value: string,
): string {
  const params = new URLSearchParams();

  for (const [name, selected] of Object.entries(current)) {
    if (selected && name !== key) params.set(name, selected);
  }

  if (current[key] !== value) {
    params.set(key, value);
  }

  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
