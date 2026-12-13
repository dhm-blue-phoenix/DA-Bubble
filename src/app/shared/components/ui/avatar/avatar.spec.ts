import { TestBed } from '@angular/core/testing';
import { Avatar } from './avatar';

describe('Avatar loading state', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Avatar],
    });
  });

  it('shows a shimmer skeleton while loading or before image load completes', () => {
    const fixture = TestBed.createComponent(Avatar);
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.skeleton-shimmer')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();

    fixture.componentRef.setInput('loading', false);
    fixture.componentRef.setInput('avatar', '2');
    fixture.detectChanges();

    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.classList.contains('opacity-0')).toBe(true);
    expect(fixture.nativeElement.querySelector('.skeleton-shimmer')).toBeTruthy();

    img.dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(img.classList.contains('opacity-100')).toBe(true);
    expect(fixture.nativeElement.querySelector('.skeleton-shimmer')).toBeNull();
  });
});
