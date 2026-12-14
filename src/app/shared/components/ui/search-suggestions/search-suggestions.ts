import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { SearchResultView } from '../../../interfaces/messages';
import { delayedLoading } from '../../../services/delayed-loading';

@Component({
  selector: 'app-search-suggestions',
  imports: [],
  templateUrl: './search-suggestions.html',
  styleUrl: './search-suggestions.css',
})
export class SearchSuggestions {
  @Input() results: SearchResultView[] = []
  private readonly loadingValue = signal(false)
  @Input() set loading(value: boolean) {
    this.loadingValue.set(value)
  }
  get loading(): boolean {
    return this.loadingValue()
  }
  showLoading = delayedLoading(() => this.loadingValue())
  @Input() direction: 'up' | 'down' = 'down'
  @Input() fullWidth = false

  @Output() select = new EventEmitter<SearchResultView>()
}
