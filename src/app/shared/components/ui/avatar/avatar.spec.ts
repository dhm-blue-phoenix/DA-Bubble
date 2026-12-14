import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Avatar } from './avatar';

describe('Avatar loading state', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Avatar],
    });
  });

  it('delays the shimmer until loading lasts 1.5 seconds', () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(Avatar);
      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.skeleton-shimmer')).toBeNull();
      expect(fixture.nativeElement.querySelector('img')).toBeNull();

      vi.advanceTimersByTime(1500);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.skeleton-shimmer')).toBeTruthy();

      fixture.componentRef.setInput('loading', false);
      fixture.componentRef.setInput('avatar', '2');
      fixture.detectChanges();

      const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
      expect(img).toBeTruthy();
      expect(img.classList.contains('opacity-0')).toBe(true);
      expect(fixture.nativeElement.querySelector('.skeleton-shimmer')).toBeTruthy();

      vi.advanceTimersByTime(1500);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.skeleton-shimmer')).toBeTruthy();

      img.dispatchEvent(new Event('load'));
      fixture.detectChanges();

      expect(img.classList.contains('opacity-100')).toBe(true);
      expect(fixture.nativeElement.querySelector('.skeleton-shimmer')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
