import {
  Component,
  ElementRef,
  computed,
  effect,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { delayedLoading } from '../../../services/delayed-loading';

@Component({
  selector: 'app-avatar',
  standalone: true,
  host: {
    'class': 'relative inline-block shrink-0 overflow-hidden rounded-full',
  },
  template: `
    @if (showSkeleton()) {
      <div class="skeleton-shimmer absolute inset-0 rounded-full" aria-hidden="true"></div>
    }
    @if (resolvedSrc(); as imgSrc) {
      <img
        #imgRef
        [src]="imgSrc"
        [alt]="alt()"
        [class]="'size-full block transition-opacity duration-150 ' + imgClass() + (isReady() ? ' opacity-100' : ' opacity-0')"
        (load)="onImageLoad()"
        (error)="onImageError()"
      />
    }
  `,
})
export class Avatar {
  /** Avatar identifier from a loaded profile (e.g. '1'..'6'). Undefined/null keeps the skeleton active. */
  readonly avatar = input<string | null | undefined>(undefined);
  /** Optional explicit image URL (used when displaying non-standard avatar assets such as default.svg). */
  readonly src = input<string | null | undefined>(undefined);
  /** Explicit external loading flag; forces the skeleton until false. */
  readonly loading = input<boolean>(false);
  /** Accessible alt text for the rendered image. */
  readonly alt = input<string>('avatar');
  /** Additional classes applied to the inner <img> element. */
  readonly imgClass = input<string>('rounded-full object-cover');

  private readonly imgRef = viewChild<ElementRef<HTMLImageElement>>('imgRef');
  private readonly loadedSrc = signal<string | null>(null);

  protected readonly resolvedSrc = computed<string | null>(() => {
    if (this.loading()) return null;
    const explicitSrc = this.src();
    if (explicitSrc !== undefined && explicitSrc !== null) {
      return explicitSrc || null;
    }
    const avatarValue = this.avatar();
    if (avatarValue === undefined || avatarValue === null) return null;
    return `assets/svg/avatar/avatar_small/${avatarValue || '1'}.svg`;
  });

  protected readonly isReady = computed<boolean>(() => {
    const currentSrc = this.resolvedSrc();
    return !!currentSrc && this.loadedSrc() === currentSrc;
  });
  protected readonly showSkeleton = delayedLoading(() => !this.isReady());

  constructor() {
    effect(() => {
      const currentSrc = this.resolvedSrc();
      const img = this.imgRef()?.nativeElement;
      if (currentSrc && img && img.complete && img.naturalWidth > 0) {
        this.loadedSrc.set(currentSrc);
      }
    });
  }

  protected onImageLoad(): void {
    const currentSrc = this.resolvedSrc();
    if (currentSrc) this.loadedSrc.set(currentSrc);
  }

  protected onImageError(): void {
    const currentSrc = this.resolvedSrc();
    if (currentSrc) this.loadedSrc.set(currentSrc);
  }
}
