import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AwardComponent } from '../../shared/ui/award.component';
import { RouterLink } from '@angular/router';
import { ContentService } from '../../core/content/content.service';
import { resolveSkills } from '../../core/content/evidence';
import { homeContent } from '../../core/content/home-content';
import { formatMonthRange } from '../../shared/format/month';

/**
 * Home below the fold (REQ-HOME-103 to 105): selected systems, an experience summary without employer names
 * and skills with evidence (decisions moved to About, spec 006). Deferred by the page (`@defer`, hydrated on viewport) so
 * its code and data stay out of the initial bundle (REQ-PERF-101). All copy comes from content/.
 */
@Component({
  selector: 'sf-home-details',
  imports: [AwardComponent, RouterLink],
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
    award: role.award,
    dates: formatMonthRange(role.start, role.end, this.ui['present'], this.content.site.locale),
  }));

  protected readonly groups = resolveSkills(this.content.skills, this.content);
}
