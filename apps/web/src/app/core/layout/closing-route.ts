import { Routes } from '@angular/router';

/**
 * Whether the closing contact section shows at `path`, read from the route config (`data.closing !== false`).
 * Used for the first paint, before the router has matched a lazy route, so the client agrees with the prerendered
 * page and nothing is added or removed after hydration (no layout shift). Flat routes only: a segment starting
 * with ":" matches any one segment; "**" matches the rest.
 */
export function closingForPath(routes: Routes, path: string): boolean {
  const segments = path.split(/[?#]/)[0].split('/').filter(Boolean);
  const match = routes.find((r) => {
    if (r.path === '**') return true;
    const parts = (r.path ?? '').split('/').filter(Boolean);
    return (
      parts.length === segments.length &&
      parts.every((p, i) => p.startsWith(':') || p === segments[i])
    );
  });
  return match?.data?.['closing'] !== false;
}
