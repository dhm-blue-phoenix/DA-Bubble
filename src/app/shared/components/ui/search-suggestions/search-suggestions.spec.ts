import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SearchSuggestions } from './search-suggestions';
import { SearchResultView } from '../../../interfaces/messages';

describe('SearchSuggestions keyboard selection', () => {
  it('confirms a search result with Enter', () => {
    const result: SearchResultView = {
      id: 'message-1',
      content: 'Hallo',
      label: '# entwicklung',
      date: '13.12.2026',
      type: 'channel',
      targetId: 'channel-1',
      threadId: null,
    };
    TestBed.configureTestingModule({
      imports: [SearchSuggestions],
    });
    const fixture = TestBed.createComponent(SearchSuggestions);
    fixture.componentRef.setInput('results', [result]);
    const select = vi.fn();
    fixture.componentInstance.select.subscribe(select);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    }));

    expect(select).toHaveBeenCalledWith(result);
  });

  it('confirms a search result with Space', () => {
    const result: SearchResultView = {
      id: 'message-1',
      content: 'Hallo',
      label: 'Direktnachricht',
      date: '13.12.2026',
      type: 'chat',
      targetId: 'chat-1',
      threadId: null,
    };
    TestBed.configureTestingModule({
      imports: [SearchSuggestions],
    });
    const fixture = TestBed.createComponent(SearchSuggestions);
    fixture.componentRef.setInput('results', [result]);
    const select = vi.fn();
    fixture.componentInstance.select.subscribe(select);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new KeyboardEvent('keydown', {
      key: ' ',
      bubbles: true,
      cancelable: true,
    }));

    expect(select).toHaveBeenCalledWith(result);
  });

  it('shows shimmer skeleton rows after search results have been loading for 1.5 seconds', () => {
    TestBed.configureTestingModule({
      imports: [SearchSuggestions],
    });
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(SearchSuggestions);
      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[aria-label="Suche läuft"]')).toBeNull();

      vi.advanceTimersByTime(1500);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[aria-label="Suche läuft"]')).toBeTruthy();
      expect(fixture.nativeElement.querySelectorAll('.skeleton-shimmer').length).toBeGreaterThan(0);
      expect(fixture.nativeElement.querySelector('.search_result_button')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not show shimmer rows if results loading finishes before the delay', () => {
    TestBed.configureTestingModule({
      imports: [SearchSuggestions],
    });
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(SearchSuggestions);
      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();
      fixture.componentRef.setInput('loading', false);
      fixture.detectChanges();

      vi.advanceTimersByTime(1500);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[aria-label="Suche läuft"]')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
