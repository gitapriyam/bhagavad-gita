import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  OnDestroy,
  Inject,
  PLATFORM_ID,
  HostListener,
  ElementRef,
  ViewChildren,
  QueryList,
  Injector,
  afterNextRender,
} from '@angular/core';
import { environment } from '../../environments/environment';
import { environment as buildEnvironment } from '../environment-loader';
import { SlokaListComponent } from '../sloka-list/sloka-list.component';
import { UtilityService } from '../services/utility.service';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { SlokaComponent } from '../sloka/sloka.component';
import { ChapterService } from '../services/chapter.service';
import { ApiService } from '../services/api.service';
import { RemoteResource } from '../models/remote-resource.model';
import { FormsModule } from '@angular/forms';
import { CookieService } from 'ngx-cookie-service';
import { LoggerService } from '@app/services/logging.service';
import { SearchResultsComponent } from '../search-results/search-results.component';
import { SandhiReaderComponent } from '../sandhi-reader/sandhi-reader.component';

type ReadingMode = 'english' | 'sanskrit' | 'sanskrit-sandhi';
type ReaderAppearance = 'light' | 'dark' | 'system';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-chapters',
  templateUrl: './chapters.component.html',
  styleUrls: ['./chapters.component.css'],
  imports: [
    CommonModule,
    FormsModule,
    SlokaListComponent,
    SlokaComponent,
    SearchResultsComponent,
    SandhiReaderComponent,
  ],
  standalone: true,
})
export class ChaptersComponent implements OnInit, OnDestroy {
  @ViewChildren('toolbarDisclosure')
  toolbarDisclosures!: QueryList<ElementRef<HTMLDetailsElement>>;
  readonly buildInfo = buildEnvironment;
  chapterId: number = 0;
  chapters: any[] = [];
  chapterName: string = '';
  showChapterView: boolean = true;
  isChapterMenuOpen = false;
  showSlokaView: boolean = false;
  slokaTitle: string = '';
  slokaCount: number = 0;
  verseNumbers: number[] = [];
  jumpVerse: number | null = null;
  jumpUnavailable = false;
  showBackToTop = false;
  private jumpTracking?: AbortController;
  windowWidth: number = 0;
  slokaId: number = 0;
  readingMode: ReadingMode = 'english';
  appearance: ReaderAppearance = 'light';
  private systemAppearance?: MediaQueryList;
  fontSize: number = 16;
  chapterAudioSrc: string = '';
  chapterResource: string = '';
  chapterTamilResource: string = '';
  showReferences: boolean = false;
  references: string[] = environment.references;
  isDropdownOpen: boolean = false;
  showHelpAndReferences = false;
  isAppDropdownOpen = false;
  chapterDropdownOpen: { [chapterId: number]: boolean } = {};

  private updateBodyOverlayClass(): void {
    if (isPlatformBrowser(this.platformId)) {
      if (this.isChapterMenuOpen && this.windowWidth < 768) {
        document.body.classList.add('chapters-overlay-open');
      } else {
        document.body.classList.remove('chapters-overlay-open');
      }
    }
  }

  constructor(
    private utilityService: UtilityService,
    private chapterService: ChapterService,
    private apiService: ApiService,
    private cookieService: CookieService,
    private logger: LoggerService,
    private injector: Injector,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    this.loadChapters();
    if (this.cookieService.get('currentChapter')) {
      this.chapterId = +this.cookieService.get('currentChapter');
    }
    this.readingMode =
      this.cookieService.get('showSanskrit') === 'true' ? 'sanskrit' : 'english';
    this.saveLanguagePreference();
    if (isPlatformBrowser(this.platformId)) {
      const savedAppearance = this.cookieService.get('readerAppearance');
      if (savedAppearance === 'dark' || savedAppearance === 'system') {
        this.appearance = savedAppearance;
      }
      this.systemAppearance = window.matchMedia?.('(prefers-color-scheme: dark)');
      this.systemAppearance?.addEventListener('change', this.applyAppearance);
      this.applyAppearance();
      this.windowWidth = window.innerWidth;
      this.showSlokas(this.chapters[this.chapterId]);
      this.adjustChapterView(this.windowWidth);
      this.updateBodyOverlayClass();
    }
    this.setChapterName(this.chapters[this.chapterId]);
    this.showReferences = false;
  }

  ngOnDestroy(): void {
    this.systemAppearance?.removeEventListener('change', this.applyAppearance);
    this.jumpTracking?.abort();
  }

  onAppearanceChange(appearance: ReaderAppearance): void {
    this.appearance = appearance;
    this.cookieService.set('readerAppearance', appearance, 365, '/');
    this.applyAppearance();
  }

  private applyAppearance = (): void => {
    const dark = this.appearance === 'dark' ||
      (this.appearance === 'system' && this.systemAppearance?.matches);
    document.documentElement.dataset['readerTheme'] = dark ? 'dark' : 'light';
  };

  private setChapterName(chapter: any): void {
    this.chapterName = this.utilityService.getChapterName(
      chapter.id,
      this.showSanskrit,
    );
  }

  private loadChapters(): void {
    this.chapterService.getChapters().subscribe(
      (response: any) => {
        this.chapters = response.chapters || response; // Handle both cases: response.chapters or response directly
      },
      (error: any) => {
        console.error('Error fetching chapters:', error);
      },
    );
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: any): void {
    if (isPlatformBrowser(this.platformId)) {
      this.windowWidth = event.target.innerWidth;
      this.adjustChapterView(this.windowWidth);
      this.updateBodyOverlayClass();
    }
  }

  private adjustChapterView(width: number): void {
    this.showChapterView = width >= 768; // Show chapter view on desktop/tablets, hide on mobile
    if (this.showChapterView) this.isChapterMenuOpen = false;
  }

  toggleMenu(navigation: HTMLElement): void {
    if (this.showChapterView) return;

    this.isChapterMenuOpen = !this.isChapterMenuOpen;
    this.updateBodyOverlayClass();
    if (this.isChapterMenuOpen) {
      afterNextRender(
        () => {
          if (this.isChapterMenuOpen) {
            navigation
              .querySelector<HTMLButtonElement>('[aria-current="true"]')
              ?.focus();
          }
        },
        { injector: this.injector },
      );
    }
  }

  showSlokas(chapter: any): void {
    this.jumpTracking?.abort();
    this.chapterId = chapter.id;
    this.cookieService.set('currentChapter', this.chapterId.toString(), 30, '/');
    this.chapterName = this.showSanskrit ? chapter.sanskrit : chapter.english;
    this.slokaCount = chapter.slokaCount;
    this.verseNumbers = Array.from({ length: this.slokaCount }, (_, index) => index + 1);
    this.jumpVerse = null;
    this.jumpUnavailable = false;
    this.showBackToTop = false;
    this.showSlokaView = false;
    if (this.showSandhi && !this.isSandhiAvailable) {
      this.readingMode = 'sanskrit';
    }

    this.assignChapterResource();
    this.assignChapterResource(true);
    this.assignChapterAudio();

    this.isChapterMenuOpen = false;
    this.updateBodyOverlayClass();
    if (isPlatformBrowser(this.platformId)) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }

  private assignChapterAudio() {
    this.apiService.getChapterAudio(this.chapterId).subscribe(
      (response: RemoteResource) => {
        this.chapterAudioSrc = response.url; // Assign the audio source
      },
      (error: any) => {
        console.error(
          `Error fetching audio URL for Chapter ${this.chapterId}:`,
          error,
        );
        this.chapterAudioSrc = '';
      },
    );
  }

  private assignChapterResource(isTamil: boolean = false): void {
    let content = this.showSanskrit ? 'sanskrit' : 'english';
    if (isTamil) {
      content = 'tamil';
    }
    this.apiService.getChapterResource(this.chapterId, content).subscribe(
      (response: RemoteResource) => {
        const chapterResource = response.url;
        if (isTamil) {
          this.chapterTamilResource = chapterResource;
        } else {
          this.chapterResource = chapterResource;
        }
      },
      (error: any) => {
        console.error(
          `Error fetching chapter URL for Chapter ${this.chapterId}:`,
          error,
        );
        this.chapterResource = '';
      },
    );
  }

  showSloka(slokaIndex: number): void {
    this.slokaId = slokaIndex;
    this.showSlokaView = true;
  }

  backToSlokaList(): void {
    this.showSlokaView = false;
  }

  jumpToVerse(reader: HTMLElement): void {
    if (this.jumpVerse === null) return;

    this.jumpTracking?.abort();
    const target = reader.querySelector<HTMLElement>(
      `[data-verse~="${this.jumpVerse}"]`,
    );
    this.jumpUnavailable = !target;
    if (target) {
      this.showBackToTop = true;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
      this.keepJumpTargetVisible(reader, target);
    }
  }

  private keepJumpTargetVisible(reader: HTMLElement, target: HTMLElement): void {
    if (typeof ResizeObserver === 'undefined') return;

    // Verses loaded around the destination can change its position after the jump.
    const tracking = new AbortController();
    this.jumpTracking = tracking;
    const observer = new ResizeObserver(() => {
      const bounds = target.getBoundingClientRect();
      const toolbarHeight = parseFloat(getComputedStyle(target).scrollMarginBlockStart);
      if (bounds.top < toolbarHeight - 1 || bounds.bottom > window.innerHeight) {
        target.scrollIntoView({ block: 'start' });
      }
    });
    observer.observe(reader);

    const timeout = setTimeout(() => tracking.abort(), 2000);
    tracking.signal.addEventListener('abort', () => {
      observer.disconnect();
      clearTimeout(timeout);
    }, { once: true });
    for (const event of ['wheel', 'pointerdown', 'touchstart', 'keydown']) {
      window.addEventListener(event, () => tracking.abort(), {
        passive: true,
        signal: tracking.signal,
      });
    }
  }

  backToTop(picker: HTMLSelectElement): void {
    this.jumpTracking?.abort();
    this.showBackToTop = false;
    picker.focus({ preventScroll: true });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }

  onReadingModeChange(mode: ReadingMode): void {
    this.jumpTracking?.abort();
    this.jumpUnavailable = false;
    const wasSanskrit = this.showSanskrit;
    this.readingMode = mode;
    if (wasSanskrit !== this.showSanskrit) {
      this.saveLanguagePreference();
      this.setChapterName(this.chapters[this.chapterId]);
      this.assignChapterResource();
    }
  }

  private saveLanguagePreference(): void {
    this.cookieService.set('showSanskrit', this.showSanskrit.toString(), 30, '/');
  }

  get showSanskrit(): boolean {
    return this.readingMode !== 'english';
  }

  get showSandhi(): boolean {
    return this.readingMode === 'sanskrit-sandhi';
  }

  get isSandhiAvailable(): boolean {
    return this.chapterId >= 1 && this.chapterId <= 18;
  }

  getChapterName(chapter: any): string {
    return this.utilityService.getChapterName(chapter.id, this.showSanskrit);
  }

  hideChapterOverlay(): void {
    this.isChapterMenuOpen = false;
    this.updateBodyOverlayClass();
  }

  closeChapterMenu(toggle: HTMLButtonElement): void {
    if (!this.isChapterMenuOpen) return;

    this.hideChapterOverlay();
    toggle.focus();
  }

  increaseFontSize(): void {
    this.fontSize += 2;
  }

  decreaseFontSize(): void {
    this.fontSize -= 2;
  }

  getApplicationTitle(): string {
    return this.utilityService.getApplicationTitle(this.showSanskrit);
  }

  openReferences(): void {
    this.showReferences = true;
  }

  closeReferences(): void {
    this.showReferences = false;
  }

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;

    if (
      this.isChapterMenuOpen &&
      !target.closest('.chapters-overlay, .chapter-menu-toggle')
    ) {
      this.hideChapterOverlay();
    }

    this.toolbarDisclosures.forEach(({ nativeElement: disclosure }) => {
      if (disclosure.open && !disclosure.contains(target)) {
        disclosure.open = false;
      }
    });

    // Close the chapter dropdown if the click is outside
    if (!target.closest('.dropdown')) {
      this.isDropdownOpen = false;
    }
    // Close the app dropdown if the click is outside
    if (!target.closest('.header-title-dropdown')) {
      this.isAppDropdownOpen = false;
    }
  }

  onSearchDialogClick(event: MouseEvent, dialog: HTMLDialogElement): void {
    if (event.target === dialog) dialog.close();
  }

  openHelpAndReferences() {
    this.showHelpAndReferences = true;
  }

  closeHelpAndReferences() {
    this.showHelpAndReferences = false;
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event) {
    const disclosure = this.toolbarDisclosures.find(
      ({ nativeElement }) => nativeElement.open,
    )?.nativeElement;
    if (disclosure) {
      disclosure.open = false;
      if (disclosure.contains(event.target as Node)) {
        disclosure.querySelector('summary')?.focus();
      }
    }
  }

  toggleAppDropdown(): void {
    this.isAppDropdownOpen = !this.isAppDropdownOpen;
  }

  toggleChapterDropdown(chapter: any, event: Event): void {
    event.stopPropagation();
    const id = chapter.id;
    this.chapterDropdownOpen[id] = !this.chapterDropdownOpen[id];
  }

  isChapterDropdownOpen(chapter: any): boolean {
    return !!this.chapterDropdownOpen[chapter.id];
  }
}
