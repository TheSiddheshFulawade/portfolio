import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ContentService } from '../../core/content/content.service';
import type { Award } from '../../core/content/content.types';

/**
 * Award thumbnail plus a native `<dialog>` lightbox (006 T11). The full-size images are not in the DOM until the
 * dialog opens, so nothing large loads before it is needed. Closes on the X button, Esc (native `cancel`) and a click
 * on the backdrop; Previous/Next buttons and the arrow keys move between slides; focus returns to the thumbnail.
 */
@Component({
  selector: 'sf-award',
  templateUrl: './award.component.html',
  styleUrl: './award.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AwardComponent {
  readonly award = input.required<Award>();

  protected readonly ui = inject(ContentService).site.ui;
  protected readonly opened = signal(false);
  protected readonly index = signal(0);
  protected readonly slide = computed(() => this.award().slides[this.index()]);
  protected readonly count = computed(() => this.award().slides.length);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  open(): void {
    this.index.set(0);
    this.opened.set(true);
    const el = this.dialog().nativeElement;
    if (typeof el.showModal === 'function') el.showModal();
    else el.setAttribute('open', '');
  }

  close(): void {
    const el = this.dialog().nativeElement;
    if (typeof el.close === 'function' && el.open) el.close();
    else {
      el.removeAttribute('open');
      this.closed();
    }
  }

  /** Runs on the native `close` event (X, Esc, backdrop) and on the fallback path. */
  protected closed(): void {
    if (!this.opened()) return;
    this.opened.set(false);
    this.trigger().nativeElement.focus();
  }

  protected step(delta: number): void {
    const n = this.count();
    this.index.update((i) => (i + delta + n) % n);
  }

  /** A click whose target is the dialog itself landed on the backdrop: the content fills the dialog box. */
  protected backdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }

  protected key(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.step(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.step(-1);
    }
  }
}
