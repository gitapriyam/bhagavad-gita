import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class VersePlaybackService {
  private activePlayer?: HTMLAudioElement;
  private requestedPlayer?: HTMLAudioElement;

  request(player: HTMLAudioElement): void {
    this.requestedPlayer = player;
  }

  isRequested(player: HTMLAudioElement): boolean {
    return this.requestedPlayer === player;
  }

  activate(player: HTMLAudioElement): void {
    this.request(player);
    if (this.activePlayer !== player) {
      this.activePlayer?.pause();
      this.activePlayer = player;
    }
  }

  release(player: HTMLAudioElement): void {
    if (this.requestedPlayer === player) {
      this.requestedPlayer = undefined;
    }
    if (this.activePlayer === player) {
      this.activePlayer = undefined;
    }
  }
}
