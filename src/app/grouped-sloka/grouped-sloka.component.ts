import { ChangeDetectionStrategy, Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { SlokaComponent } from '../sloka/sloka.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VerseActionsComponent } from '../verse-actions/verse-actions.component';
import { SlokaData } from '@app/models/sloka-data.model';
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-grouped-sloka',
  template: `
    <div class="sloka-group-container">
      <div *ngFor="let slokaId of group">
        <h4 tabindex="-1" [attr.data-verse]="slokaId + 1">{{ getSlokaTitle(slokaId) }}</h4>
        <div (click)="onToggleGroup(slokaId)" class="custom-pre clickable">
          <ng-container *ngIf="slokas[slokaId] as sloka; else loading">
            <pre class="custom-pre clickable">{{ sloka.text }}</pre>
          </ng-container>
        </div>
        <ng-template #loading>
          <pre class="custom-pre clickable">Loading sloka {{ slokaId }}...</pre>
        </ng-template>
        <app-verse-actions
          [chapterId]="chapterId"
          [verseNumber]="slokaId + 1"
          [sloka]="slokas[slokaId] ?? null"
        ></app-verse-actions>
      </div>
      <div *ngIf="expandedSloka === group[0]">
        <app-sloka
          [chapterId]="chapterId"
          [slokaGroup]="group"
          [showSanskrit]="showSanskrit"
          [sloka]="selectedSloka !== null ? (slokas[selectedSloka] ?? null) : null"
          (slokaChange)="onSlokaSelected($event)"
        ></app-sloka>
      </div>
    </div>
  `,
  standalone: true,
  imports: [CommonModule, FormsModule, SlokaComponent, VerseActionsComponent],
})
export class GroupedSlokaComponent implements OnInit {
  @Input() expandedSloka!: number; // Add this property to track the expanded sloka
  @Input() group!: number[];
  @Input() slokas!: Partial<Record<number, SlokaData>>;
  @Input() chapterId!: number;
  @Input() showSanskrit!: boolean;
  @Output() toggleGroup = new EventEmitter<number>();
  selectedSloka: number | null = null;
  onToggleGroup(slokaId: number): void {
    this.toggleGroup.emit(slokaId);
  }

  ngOnInit(): void {
    // Set the selected sloka to the first one in the group by default
    this.selectedSloka = this.group[0];
  }
  getSlokaTitle(slokaId: number): string {
    return `Sloka ${slokaId + 1}`;
  }

  onSlokaSelected(slokaId: number) {
    this.selectedSloka = slokaId;
  }
}
