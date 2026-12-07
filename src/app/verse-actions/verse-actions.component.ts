import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { SlokaData } from '../models/sloka-data.model';
import { ApiService } from '../services/api.service';
import { VersePlaybackService } from '../services/verse-playback.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-verse-actions',
  standalone: true,
  templateUrl: './verse-actions.component.html',
  styleUrls: ['./verse-actions.component.css'],
})
export class VerseActionsComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) chapterId!: number;
  @Input({ required: true }) verseNumber!: number;
  // Sandhi supplies the verse text separately and fetches its resources on demand.
  @Input() sloka?: SlokaData | null;
  @Input() showVerseNumber = false;

  @ViewChild('player', { static: true }) player?: ElementRef<HTMLAudioElement>;

  showAudio = false;
  showMeaning = false;
  loading = false;
  loadFailed = false;
  audioMessage = '';
  private fetchedSloka?: SlokaData;
  private request?: Subscription;
  private playAttempt = 0;

  constructor(
    private apiService: ApiService,
    private playback: VersePlaybackService,
  ) {}

  get resources(): SlokaData | null | undefined {
    return this.sloka === undefined ? this.fetchedSloka : this.sloka;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['chapterId'] ||
      changes['verseNumber'] ||
      (changes['sloka'] && this.sloka === null)
    ) {
      this.reset();
    }
  }

  ngOnDestroy(): void {
    this.reset();
  }

  toggleAudio(): void {
    const player = this.player?.nativeElement;
    this.showAudio = !this.showAudio;
    this.audioMessage = '';
    if (this.showAudio) {
      if (player) this.playback.request(player);
      if (this.resources) {
        this.playAudio();
      } else {
        this.loadResources();
      }
    } else {
      this.playAttempt++;
      if (player) {
        player.pause();
        this.playback.release(player);
      }
    }
  }

  toggleMeaning(): void {
    this.showMeaning = !this.showMeaning;
    if (this.showMeaning) this.loadResources();
  }

  onPlay(player: HTMLAudioElement): void {
    this.audioMessage = '';
    this.playback.activate(player);
  }

  onAudioError(player: HTMLAudioElement): void {
    if (this.showAudio && player.hasAttribute('src')) {
      this.audioMessage = 'Unable to play this verse’s audio.';
    }
  }

  private loadResources(): void {
    if (this.sloka !== undefined || this.fetchedSloka || this.loading) return;

    this.loadFailed = false;
    this.loading = true;
    this.request = this.apiService
      .getSloka(this.chapterId, this.verseNumber, 'sanskrit')
      .subscribe({
        next: (sloka) => {
          this.fetchedSloka = sloka;
          this.loading = false;
          if (this.showAudio) this.playAudio();
        },
        error: () => {
          this.loading = false;
          this.loadFailed = true;
        },
      });
  }

  private playAudio(): void {
    const audio = this.player?.nativeElement;
    const source = this.resources?.audio_url?.trim();
    if (!audio || !source) return;

    if (audio.getAttribute('src') !== source) {
      audio.src = source;
    }
    if (!this.playback.isRequested(audio)) return;

    if (audio.error) {
      audio.load();
    }
    const attempt = ++this.playAttempt;
    void audio.play()?.catch((error: DOMException) => {
      if (attempt !== this.playAttempt || error.name === 'AbortError') return;
      this.audioMessage = error.name === 'NotAllowedError'
        ? 'Press Play in the audio player to start.'
        : 'Unable to play this verse’s audio.';
    });
  }

  private reset(): void {
    this.request?.unsubscribe();
    this.playAttempt++;
    this.fetchedSloka = undefined;
    this.loading = false;
    this.loadFailed = false;
    this.showAudio = false;
    this.showMeaning = false;
    this.audioMessage = '';
    const audio = this.player?.nativeElement;
    if (audio) {
      this.playback.release(audio);
      if (audio.hasAttribute('src')) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
    }
  }
}
