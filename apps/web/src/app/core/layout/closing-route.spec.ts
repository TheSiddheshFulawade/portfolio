import { routes } from '../../app.routes';
import { closingForPath } from './closing-route';

// RD-09 /404 CLS: before the first lazy navigation ends the router has no matched route, so the shell must decide
// from the URL whether the closing contact section is present. A wrong guess adds then removes the section, which
// pushes the footer down and back (layout shift 0.12 twice at 375 px on /404).
describe('closingForPath', () => {
  it('REQ-UI-101 pages without route data get the closing contact section', () => {
    for (const path of ['/', '/projects', '/projects/payflow', '/notes/some-note', '/about'])
      expect(closingForPath(routes, path)).toBe(true);
  });

  it('REQ-UI-101 /contact and /404 do not repeat the contact section', () => {
    expect(closingForPath(routes, '/contact')).toBe(false);
    expect(closingForPath(routes, '/404')).toBe(false);
  });

  it('REQ-UI-101 an unknown URL falls to the not-found route: no closing section', () => {
    expect(closingForPath(routes, '/no-such-page')).toBe(false);
    expect(closingForPath(routes, '/projects/a/b')).toBe(false);
  });

  it('REQ-UI-101 ignores query, fragment and a trailing slash', () => {
    expect(closingForPath(routes, '/contact/?a=1#top')).toBe(false);
    expect(closingForPath(routes, '/projects/?a=1#top')).toBe(true);
  });
});
