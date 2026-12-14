import { Component, input } from '@angular/core';

@Component({
  selector: 'app-spinner',
  standalone: true,
  host: {
    'class': 'inline-flex items-center justify-center pointer-events-none',
    '[attr.aria-hidden]': '"true"',
  },
  template: `
    <svg
      class="da-spin"
      [style.width.px]="size()"
      [style.height.px]="size()"
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        stroke-opacity="0.25"
        stroke-width="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
      />
    </svg>
  `,
})
export class Spinner {
  /** Diameter of the spinner in pixels. */
  readonly size = input<number>(20);
}
