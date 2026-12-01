import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentService } from '../../core/content/content.service';
import { DecisionEvidence } from '../../core/content/content.types';
import { resolveEvidence } from '../../core/content/evidence';
import { decisions, homeContent } from '../../core/content/home-content';

/** An evidence link under a decision: an external url, or a route of this site. */
interface DecisionLink {
  label: string;
  href?: string;
  link?: string[];
}

/**
 * Engineering decisions (REQ-HOME-105): title, choice, rejected option, reason, cost and evidence. Shown on About
 * under Skills (spec 006 REQ-HOME-201). All copy comes from content/.
 */
@Component({
  selector: 'sf-decisions',
  imports: [RouterLink],
  templateUrl: './decisions.component.html',
  styleUrl: './decisions.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DecisionsComponent {
  private readonly content = inject(ContentService);

  protected readonly sections = homeContent.sections;
  protected readonly ui = { ...this.content.site.ui, ...homeContent.ui };

  protected readonly decisions = decisions.map((d) => ({
    ...d,
    links: d.evidence
      .map((e) => this.decisionLink(e))
      .filter((l): l is DecisionLink => l !== undefined),
  }));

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
