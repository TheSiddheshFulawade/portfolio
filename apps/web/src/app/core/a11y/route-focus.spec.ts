import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render } from '@testing-library/angular';
import { RouteFocus } from './route-focus';

@Component({
  selector: 'sf-host',
  template: `<main id="main" tabindex="-1">
    <h1>Experience</h1>
    <article id="2024-11-rebit"><h2>Role</h2></article>
    <div id="demo-payflow" data-focus="heading">
      <section><h2 id="board">Board</h2></section>
    </div>
  </main>`,
})
class HostComponent {}

describe('RouteFocus', () => {
  it('REQ-UI-005 focuses the element named by the URL fragment when it exists', async () => {
    await render(HostComponent);

    TestBed.inject(RouteFocus).focusTarget('2024-11-rebit');

    expect(document.activeElement?.id).toBe('2024-11-rebit');
  });

  it('REQ-PROJ-201 an anchor marked data-focus="heading" hands focus to its first heading', async () => {
    await render(HostComponent);

    TestBed.inject(RouteFocus).focusTarget('demo-payflow');

    expect(document.activeElement?.id).toBe('board');
  });

  it('REQ-PROJ-201 on first load, a data-focus="heading" anchor focuses its heading; other anchors do nothing', async () => {
    await render(HostComponent);
    const focus = TestBed.inject(RouteFocus);

    focus.focusAnchorHeading('2024-11-rebit');
    expect(document.activeElement?.id).not.toBe('2024-11-rebit');
    focus.focusAnchorHeading('demo-payflow');
    expect(document.activeElement?.id).toBe('board');
  });

  it('REQ-UI-005 falls back to the main heading', async () => {
    await render(HostComponent);

    TestBed.inject(RouteFocus).focusTarget('missing');

    expect(document.activeElement?.tagName).toBe('H1');
  });
});
