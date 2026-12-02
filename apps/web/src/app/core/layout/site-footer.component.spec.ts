import { render, screen } from '@testing-library/angular';
import { ContentService } from '../content/content.service';
import { SiteFooterComponent } from './site-footer.component';

describe('SiteFooterComponent', () => {
  it('REQ-UI-001 shows the footer note, public links and the source link from content', async () => {
    await render(SiteFooterComponent);

    expect(screen.getByRole('contentinfo')).toBeTruthy();
    expect(screen.getByText(/Built with Angular, prerendered/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'GitHub' }).getAttribute('href')).toBe(
      'https://github.com/TheSiddheshFulawade',
    );
    expect(screen.getByRole('link', { name: 'LinkedIn' })).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'hello@siddheshfulawade.com' }).getAttribute('href'),
    ).toBe('mailto:hello@siddheshfulawade.com');
    expect(screen.getByRole('link', { name: 'Source on GitHub' }).getAttribute('href')).toBe(
      'https://github.com/TheSiddheshFulawade/portfolio',
    );
  });
});

describe('SiteFooterComponent resume (spec 006 REQ-RES-001)', () => {
  it('REQ-RES-001 offers the resume as a download when the profile has one', async () => {
    await render(SiteFooterComponent, {
      providers: [
        {
          provide: ContentService,
          useFactory: () => {
            const real = new ContentService();
            return Object.assign(real, {
              profile: { ...real.profile, resume: { label: 'Resume (PDF)', url: '/r.pdf' } },
            });
          },
        },
      ],
    });

    const link = screen.getByRole('link', { name: 'Resume (PDF)' });
    expect(link.getAttribute('href')).toBe('/r.pdf');
    expect(link.hasAttribute('download')).toBe(true);
  });

  it('REQ-RES-001 shows no resume link while the profile has none', async () => {
    await render(SiteFooterComponent, {
      providers: [
        {
          provide: ContentService,
          useFactory: () => {
            const real = new ContentService();
            return Object.assign(real, { profile: { ...real.profile, resume: undefined } });
          },
        },
      ],
    });

    expect(screen.queryByRole('link', { name: /resume/i })).toBeNull();
  });
});
