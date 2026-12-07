import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ApiService } from '../services/api.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SlokaSearchResult } from '@app/models/sloka-search-result.model';
import { UtilityService } from '@app/services/utility.service';
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-search-results',
  templateUrl: './search-results.component.html',
  styleUrls: ['./search-results.component.css'],
  imports: [CommonModule, FormsModule],
  standalone: true,
})
export class SearchResultsComponent {
  results: SlokaSearchResult[] = [];
  searchTerm = '';
  searchLang = 'english'; // Default language for search
  topRecords = 10;
  loading = false;
  searched = false;
  errorMessage = '';

  constructor(
    private api: ApiService,
    private utilityService: UtilityService,
  ) {}

  onSearch() {
    if (this.loading) return;

    const term = this.searchTerm.trim().toLowerCase();
    this.results = [];
    this.errorMessage = '';
    this.searched = !!term;
    if (!term) {
      this.errorMessage = 'Enter a search term.';
      return;
    }

    this.loading = true;
    this.api.searchCognitive(term, this.searchLang, this.topRecords).subscribe({
      next: (results) => {
        this.loading = false;
        if (Array.isArray(results)) {
          this.results = results;
        } else {
          this.errorMessage = 'Search is unavailable right now. Try again.';
        }
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Search is unavailable right now. Try again.';
      },
    });
  }
  onClearSearch() {
    this.searchTerm = '';
    this.results = [];
    this.searched = false;
    this.errorMessage = '';
  }

  getSlokaTitle(chapter: number, index: number): string {
    const chapterTitle = this.utilityService.getChapterName(chapter, false);
    return `${chapterTitle}, Sloka ${index}`;
  }
}
