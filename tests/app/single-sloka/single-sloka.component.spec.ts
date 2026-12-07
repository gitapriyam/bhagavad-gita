import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SingleSlokaComponent } from '@app/single-sloka/single-sloka.component';
import { SlokaComponent } from '@app/sloka/sloka.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { UtilityService } from '@app/services/utility.service';
import { SlokaData } from '@app/models/sloka-data.model';

beforeAll(() => {
  Object.defineProperty(window.HTMLMediaElement.prototype, 'pause', {
    configurable: true,
    value: jest.fn(),
  });
  Object.defineProperty(window.HTMLMediaElement.prototype, 'load', {
    configurable: true,
    value: jest.fn(),
  });
  Object.defineProperty(window.HTMLMediaElement.prototype, 'play', {
    configurable: true,
    value: jest.fn().mockResolvedValue(undefined),
  });
});

describe('SingleSlokaComponent', () => {
  let component: SingleSlokaComponent;
  let fixture: ComponentFixture<SingleSlokaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        CommonModule,
        FormsModule,
        HttpClientTestingModule,
        SlokaComponent,
      ],
      providers: [UtilityService],
    }).compileComponents();

    fixture = TestBed.createComponent(SingleSlokaComponent);
    component = fixture.componentInstance;
    // Provide default inputs
    component.index = 0;
    component.sloka = { text: 'Sloka 1 text' } as SlokaData | null;
    component.expandedSloka = 0;
    component.chapterId = 1;
    component.showSanskrit = false;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit slokaToggle event when onToggle is called', () => {
    jest.spyOn(component.slokaToggle, 'emit');
    component.onToggle();
    expect(component.slokaToggle.emit).toHaveBeenCalledWith(0);
  });

  it('opens meaning and plays audio inline for the displayed verse', () => {
    component.expandedSloka = -1;
    component.sloka = {
      chapter: 1,
      sloka_number: 1,
      text: 'Sloka 1 text',
      meaning: 'Meaning of verse one.',
      audio_url: '/verse-1.mp3',
    };
    fixture.detectChanges();

    const page: HTMLElement = fixture.nativeElement;
    const controls = page.querySelector('app-verse-actions')!;
    const [listen, meaning] = Array.from(controls.querySelectorAll('button'));
    const audio = controls.querySelector('audio')!;
    const play = jest.spyOn(audio, 'play');

    meaning.click();
    fixture.detectChanges();
    expect(meaning.getAttribute('aria-expanded')).toBe('true');
    expect(controls.textContent).toContain('Meaning of verse one.');

    listen.click();
    fixture.detectChanges();
    expect(audio.getAttribute('src')).toBe('/verse-1.mp3');
    expect(play).toHaveBeenCalledTimes(1);
    expect(page.querySelector('[data-verse="1"]')?.textContent).toContain('Verse 1');
  });

  it('should return correct sloka title', () => {
    jest
      .spyOn(component['utilityService'], 'getSlokaTitle')
      .mockReturnValue('Sloka 1');
    expect(component.getSlokaTitle(0)).toBe('Sloka 1');
  });
});
