import { render, screen, fireEvent } from '@testing-library/angular';
import { ContentService } from '../../core/content/content.service';
import { AwardComponent } from './award.component';

// jsdom has no modal dialog: emulate showModal/close as the browser does (close fires a `close` event).
function stubDialog(): void {
  const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
  proto['showModal'] = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  proto['close'] = function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

describe('AwardComponent (006 T11)', () => {
  const content = new ContentService();
  const award = content.experience.find((r) => r.award)!.award!;

  beforeEach(stubDialog);

  async function setup() {
    const r = await render(AwardComponent, { inputs: { award } });
    const trigger = screen.getByRole('button', { name: new RegExp(award.action) });
    const dialog = r.container.querySelector('dialog') as HTMLDialogElement;
    return { ...r, trigger, dialog };
  }

  it('006-T11 shows a lazy thumbnail button with the label and loads no full-size image before it opens', async () => {
    const { trigger, container } = await setup();
    expect(trigger.textContent).toContain(award.label);
    const thumb = trigger.querySelector('img')!;
    expect(thumb.getAttribute('loading')).toBe('lazy');
    expect(thumb.getAttribute('width')).toBe(String(award.thumb.width));
    expect(trigger.querySelectorAll('source').length).toBe(2);
    for (const s of award.slides) expect(container.innerHTML).not.toContain(s.src);
  });

  it('006-T11 opens the dialog on the first slide with its alt text and caption', async () => {
    const { trigger, dialog } = await setup();
    fireEvent.click(trigger);
    await Promise.resolve();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(screen.getByAltText(award.slides[0].alt)).toBeTruthy();
    expect(dialog.textContent).toContain(award.slides[0].caption);
  });

  it('006-T11 Next, Previous and the arrow keys move between slides and wrap', async () => {
    const { trigger, dialog, fixture } = await setup();
    fireEvent.click(trigger);
    fixture.detectChanges();
    fireEvent.click(screen.getByRole('button', { name: content.site.ui['awardNext'] }));
    fixture.detectChanges();
    expect(screen.getByAltText(award.slides[1].alt)).toBeTruthy();
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    fixture.detectChanges();
    expect(screen.getByAltText(award.slides[0].alt)).toBeTruthy();
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    fixture.detectChanges();
    expect(screen.getByAltText(award.slides[1].alt)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: content.site.ui['awardPrevious'] }));
    fixture.detectChanges();
    expect(screen.getByAltText(award.slides[0].alt)).toBeTruthy();
  });

  it('006-T11 closes on the X button and returns focus to the thumbnail', async () => {
    const { trigger, dialog, fixture } = await setup();
    fireEvent.click(trigger);
    fixture.detectChanges();
    fireEvent.click(screen.getByRole('button', { name: content.site.ui['awardClose'] }));
    fixture.detectChanges();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('006-T11 closes on a backdrop click (target is the dialog) but not on a click inside the frame', async () => {
    const { trigger, dialog, fixture } = await setup();
    fireEvent.click(trigger);
    fixture.detectChanges();
    fireEvent.click(screen.getByAltText(award.slides[0].alt));
    expect(dialog.hasAttribute('open')).toBe(true);
    fireEvent.click(dialog);
    fixture.detectChanges();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('006-T11 a native close (Esc) returns focus to the thumbnail', async () => {
    const { trigger, dialog, fixture } = await setup();
    fireEvent.click(trigger);
    fixture.detectChanges();
    dialog.close();
    fixture.detectChanges();
    expect(document.activeElement).toBe(trigger);
  });
});
