import { ChangeDetectionStrategy, Component, Input, Output, EventEmitter } from '@angular/core';
import { UtilityService } from '../services/utility.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SlokaComponent } from '../sloka/sloka.component';
import { VerseActionsComponent } from '../verse-actions/verse-actions.component';
import { SlokaData } from '@app/models/sloka-data.model';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-single-sloka',
  template: `<div class="sloka-single-container">
    <h4 tabindex="-1" [attr.data-verse]="index + 1">{{ getSlokaTitle(index) }}</h4>
    <div (click)="onToggle()" class="custom-pre clickable">
      <ng-container *ngIf="sloka !== undefined && sloka !== null; else loading">
        <pre class="custom-pre clickable">{{ sloka.text }}</pre>
      </ng-container>
    </div>
    <ng-template #loading>
      <pre class="custom-pre clickable">Loading sloka {{ index + 1 }}...</pre>
    </ng-template>
    <app-verse-actions
      [chapterId]="chapterId"
      [verseNumber]="index + 1"
      [sloka]="sloka ?? null"
    ></app-verse-actions>
    <div *ngIf="expandedSloka === index">
      <app-sloka
        [chapterId]="chapterId"
        [slokaTitle]="getSlokaTitle(index)"
        [slokaGroup]="[index]"
        [sloka]="sloka"
        [showSanskrit]="showSanskrit"
      ></app-sloka>
    </div>
  </div>`,
  standalone: true,
  imports: [CommonModule, FormsModule, SlokaComponent, VerseActionsComponent],
})
export class SingleSlokaComponent {
  @Input() index!: number;
  @Input() sloka!: SlokaData | null; // Use SlokaData type for slokas
  @Input() expandedSloka!: number;
  @Input() chapterId!: number;
  @Input() showSanskrit: boolean = false;
  @Output() slokaToggle = new EventEmitter<number>();

  constructor(private utilityService: UtilityService) {}

  onToggle(): void {
    this.slokaToggle.emit(this.index);
  }

  getSlokaTitle(index: number): string {
    return this.utilityService.getSlokaTitle(index + 1, this.showSanskrit);
  }
}
