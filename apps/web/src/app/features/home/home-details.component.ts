import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentService } from '../../core/content/content.service';
import { DecisionEvidence } from '../../core/content/content.types';
import { resolveEvidence, resolveSkills } from '../../core/content/evidence';
import { decisions, homeContent } from '../../core/content/home-content';
import { formatMonthRange } from '../../shared/format/month';

/** An evidence link under a decision: an external url, or a route of this site. */
interface DecisionLink {
  label: string;
  href?: string;
  link?: string[];
}

/**
 * Home below the fold (REQ-HOME-103 to 105): selected systems, an experience summary without employer names,
 * engineering decisions and capabilities with evidence. Deferred by the page (`@defer`, hydrated on viewport) so
 * its code and data stay out of the initial bundle (REQ-PERF-101). All copy comes from content/.
 */
@Component({
  selector: 'sf-home-details',
  imports: [RouterLink],
  templateUrl: './home-details.component.html',
  styleUrl: './home-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeDetailsComponent {
  private readonly content = inject(ContentService);

  protected readonly sections = homeContent.sections;
  protected readonly ui = { ...this.content.site.ui, ...homeContent.ui };
  protected readonly featured = this.content.featuredProjects;

  /** Roles by title, dates and place only: employer names appear on the Experience page (brief decision 4). */
  protected readonly roles = this.content.experience.map((role) => ({
    id: role.id,
    title: role.title,
    location: role.location,
    summary: role.homeSummary ?? role.summary,
    dates: formatMonthRange(role.start, role.end, this.ui['present'], this.content.site.locale),
  }));

  protected readonly decisions = decisions.map((d) => ({
    ...d,
    links: d.evidence
      .map((e) => this.decisionLink(e))
      .filter((l): l is DecisionLink => l !== undefined),
  }));

  protected readonly groups = resolveSkills(this.content.skills, this.content);

  private decisionLink(e: DecisionEvidence): DecisionLink | undefined {
    if (e.url) return { label: e.label, href: e.url };
    const found = e.ref ? resolveEvidence(e.ref, this.content) : undefined;
    if (!found) return undefined;
    return {
      label: e.label,
      href: found.href,
      link: found.href ? undefined : found.link,
    };
  }
}
