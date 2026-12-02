import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import { ContentService } from '../../core/content/content.service';
import { decisions, homeContent } from '../../core/content/home-content';
import { DecisionsComponent } from './decisions.component';

// Moved from the Home spec: decisions now sit on About under Skills (spec 006 REQ-HOME-201).
const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
const region = (name: string) => screen.getByRole('region', { name });

async function setup() {
  await render(DecisionsComponent, { providers: [provideRouter([])] });
}

describe('DecisionsComponent', () => {
  describe('engineering decisions (REQ-HOME-105)', () => {
    it('REQ-HOME-105 each decision shows title, choice, rejected option, reason, cost and evidence links', async () => {
      await setup();
      const content = TestBed.inject(ContentService);
      const ui = { ...content.site.ui, ...homeContent.ui };
      const section = region(homeContent.sections['decisions']);

      expect(decisions.length).toBeGreaterThan(0);
      for (const d of decisions) {
        const heading = within(section).getByRole('heading', { name: d.title });
        const item = heading.closest('li, article') as HTMLElement;
        expect(item, `${d.title} sits in its own list item or article`).not.toBeNull();
        const text = norm(item.textContent);

        for (const [label, value] of [
          [ui['chosen'], d.choice],
          [ui['rejected'], d.rejected],
          [ui['reason'], d.reason],
          [ui['cost'], d.cost],
        ]) {
          expect(text, `${d.title}: label ${label}`).toContain(label);
          expect(text, `${d.title}: ${label} text`).toContain(norm(value));
        }
        expect(text).toContain(ui['evidence']);
        for (const e of d.evidence) {
          const link = within(item).getByRole('link', { name: e.label });
          if (e.url) expect(link.getAttribute('href')).toBe(e.url);
          else expect(link.getAttribute('href')).toBeTruthy();
        }
      }
      expect(norm(section.textContent)).toContain(homeContent.sections['decisionsIntro']);
    });

    it('REQ-HOME-105 decisions appear in content order, each once', async () => {
      await setup();
      const section = region(homeContent.sections['decisions']);
      const titles = within(section)
        .getAllByRole('heading', { level: 3 })
        .map((h) => norm(h.textContent));

      expect(titles).toEqual(decisions.map((d) => d.title));
    });
  });
});
