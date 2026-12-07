import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { ChaptersComponent } from '@app/chapters/chapters.component';

describe('ChaptersComponent', () => {
  let component: ChaptersComponent;
  let fixture: ComponentFixture<ChaptersComponent>;
  let http: HttpTestingController;
  let page: HTMLElement;
  let scrollTo: jest.SpyInstance;

  beforeEach(async () => {
    scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [provideZoneChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(ChaptersComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => scrollTo.mockRestore());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('submits Search as a form and shows the empty result state', async () => {
    await fixture.whenStable();
    const input = page.querySelector<HTMLInputElement>('.search-input')!;
    input.value = 'karma';
    input.dispatchEvent(new Event('input'));
    page.querySelector<HTMLButtonElement>('form.search-bar button[type="submit"]')!.click();

    http.expectOne(({ url, params }) =>
      url === '/api/slokaSearch' && params.get('searchText') === 'karma',
    ).flush([]);
    fixture.detectChanges();

    expect(page.querySelector('.no-results')?.textContent?.trim()).toBe('No results found.');
  });

  it('shows feedback when the search response has an unexpected format', async () => {
    await fixture.whenStable();
    const input = page.querySelector<HTMLInputElement>('.search-input')!;
    input.value = 'karma';
    input.dispatchEvent(new Event('input'));
    page.querySelector('form.search-bar')!.dispatchEvent(new Event('submit'));

    http.expectOne(({ url }) => url === '/api/slokaSearch').flush({});
    fixture.detectChanges();
    expect(page.querySelector('.search-dialog [role="alert"]')?.textContent)
      .toContain('Search is unavailable');
  });

  it('shows the three chapter resource links in Downloads', () => {
    component.onReadingModeChange('english');
    component.showSlokas(component.chapters[2]);
    const links = [
      ['/api/chapterAudio/2', 'Download audio', '/chapter-2.mp3'],
      ['/api/chapterResource/2?content=english', 'Download PDF', '/chapter-2.pdf'],
      ['/api/chapterResource/2?content=tamil', 'Download Tamil PDF', '/chapter-2-tamil.pdf'],
    ];

    for (const [resource, , url] of links) {
      const requests = http.match(resource);
      expect(requests.length).toBeGreaterThan(0);
      requests.forEach((request) => request.flush({ url }));
    }
    fixture.detectChanges();

    const downloads = page.querySelector<HTMLDetailsElement>('.chapter-downloads')!;
    expect(downloads.querySelector('summary')?.textContent?.trim()).toBe('Downloads');
    expect(
      Array.from(downloads.querySelectorAll('a'), (link) => [
        link.textContent?.trim(),
        link.getAttribute('href'),
      ]),
    ).toEqual(links.map(([, label, url]) => [label, url]));
  });

  it('jumps to the selected verse heading and resets the picker on chapter change', async () => {
    component.showSlokas(component.chapters[2]);
    selectReadingMode('english');
    const picker = page.querySelector<HTMLSelectElement>('#verse-jump')!;
    const target = page.querySelector<HTMLElement>('[data-verse="70"]')!;
    target.scrollIntoView = jest.fn();
    const focus = jest.spyOn(target, 'focus');

    picker.selectedIndex = 70;
    picker.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    page.querySelector('form.verse-jump')!.dispatchEvent(new Event('submit'));

    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(target.scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
    fixture.detectChanges();

    const returnButton = page.querySelector<HTMLButtonElement>('.back-to-top')!;
    expect(returnButton.textContent?.trim()).toBe('Back to Top');
    const pickerFocus = jest.spyOn(picker, 'focus');
    scrollTo.mockClear();
    returnButton.click();
    fixture.detectChanges();
    expect(pickerFocus).toHaveBeenCalledWith({ preventScroll: true });
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
    expect(page.querySelector('.back-to-top')).toBeNull();

    component.showSlokas(component.chapters[19]);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(picker.selectedIndex).toBe(0);
    expect(picker.options.length).toBe(23);
  });

  function openSandhi(): void {
    component.showSlokas(component.chapters[2]);
    fixture.detectChanges();
    selectReadingMode('sanskrit-sandhi');
  }

  function selectReadingMode(mode: string): void {
    const menu = page.querySelector<HTMLSelectElement>(
      '#reading-mode',
    )!;
    menu.value = mode;
    menu.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  it('uses one chapter request for the passages and expandable verse groups', () => {
    openSandhi();
    expect(page.querySelector('app-sloka-list')).toBeNull();
    expect(page.querySelector('[role="status"]')?.textContent).toContain(
      'Loading Sanskrit Sandhi',
    );
    http.expectOne('/api/chapter/2?content=sanskrit-sandhi').flush({
      opening: { sloka: 'अथ द्वितीयोऽध्यायः', sandhi: 'अथ द्वितीयः अध्यायः' },
      slokas: [
        {
          number: '2-42-43-44',
          verses: [42, 43, 44],
          sloka: 'यामिमां पुष्पितां वाचं\nप्रवदन्त्यविपश्चितः',
          sandhi: 'याम् इमाम्',
          anvaya: 'अविपश्चितः',
        },
      ],
      closing: { sloka: 'इति', sandhi: 'इति' },
    });
    fixture.detectChanges();

    const reader = page.querySelector('app-sandhi-reader')!;
    const labels = Array.from(reader.querySelectorAll('h3'), (heading) =>
      heading.textContent?.trim(),
    );
    expect(labels).toEqual(['मङ्गलाचरणम्', 'श्लोकाः 42-44', 'पुष्पिका']);
    const groupedHeading = reader.querySelector<HTMLElement>('[data-verse~="43"]')!;
    groupedHeading.scrollIntoView = jest.fn();
    component.jumpVerse = 43;
    component.jumpToVerse(page.querySelector('.reading-column')!);
    expect(groupedHeading.scrollIntoView).toHaveBeenCalledWith({ block: 'start' });

    const middleVerse = reader.querySelector('[aria-label="Verse 43 controls"]')!;
    const meaning = middleVerse.querySelectorAll('button')[1];
    meaning.click();
    http.expectOne('/api/sloka/2/43?content=sanskrit').flush({
      meaning: 'Meaning for verse 43.',
    });
    fixture.detectChanges();
    expect(middleVerse.parentElement?.textContent).toContain('Meaning for verse 43.');
    const [opening, group] = Array.from(
      reader.querySelectorAll<HTMLButtonElement>('button[aria-expanded]'),
    );
    expect(group.textContent).toContain('वाचं\nप्रवदन्त्यविपश्चितः');
    group.click();
    fixture.detectChanges();
    expect(group.getAttribute('aria-expanded')).toBe('true');
    const details = reader.querySelector<HTMLElement>(
      '#' + group.getAttribute('aria-controls'),
    )!;
    expect(details.hidden).toBe(false);
    expect(details.textContent).toContain('सन्धिविग्रह');
    expect(details.textContent).toContain('अन्वय');

    opening.click();
    fixture.detectChanges();
    expect(opening.getAttribute('aria-expanded')).toBe('true');
    expect(group.getAttribute('aria-expanded')).toBe('false');
    expect(details.hidden).toBe(true);
    http.expectNone((request) => request.url.includes('/slokaResource/'));
    http.expectNone('/api/chapter/2?content=sanskrit-sandhi');

    selectReadingMode('sanskrit');
    expect(page.querySelector('app-sandhi-reader')).toBeNull();
    expect(page.querySelector('app-sloka-list')).toBeTruthy();
    expect(component.showSanskrit).toBe(true);

    selectReadingMode('english');
    expect(component.showSanskrit).toBe(false);
  });

  it('cancels the previous chapter request and can retry a failed chapter', () => {
    openSandhi();
    const previous = http.expectOne('/api/chapter/2?content=sanskrit-sandhi');

    component.showSlokas(component.chapters[3]);
    fixture.detectChanges();
    expect(previous.cancelled).toBe(true);
    http.expectOne('/api/chapter/3?content=sanskrit-sandhi').flush(null, {
      status: 500,
      statusText: 'Internal Server Error',
    });
    fixture.detectChanges();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'Unable to load Sanskrit Sandhi',
    );
    page.querySelector<HTMLButtonElement>('app-sandhi-reader button')!.click();
    http
      .expectOne('/api/chapter/3?content=sanskrit-sandhi')
      .flush({ slokas: [] });
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')?.textContent).toContain(
      'Sanskrit Sandhi is not available',
    );

    component.showSlokas(component.chapters[19]);
    fixture.detectChanges();
    expect(page.querySelector('app-sandhi-reader')).toBeNull();
    expect(
      page.querySelector<HTMLOptionElement>('option[value="sanskrit-sandhi"]')
        ?.disabled,
    ).toBe(true);
    expect(component.readingMode).toBe('sanskrit');
    http.expectNone('/api/chapter/19?content=sanskrit-sandhi');
  });
});
