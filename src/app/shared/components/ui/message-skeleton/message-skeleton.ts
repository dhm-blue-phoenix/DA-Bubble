import { Component, computed, input } from '@angular/core';

interface SkeletonRow {
  own: boolean;
  nameWidth: string;
  lineWidths: string[];
}

const SKELETON_PATTERNS: SkeletonRow[] = [
  { own: false, nameWidth: 'w-28', lineWidths: ['w-56 max-w-full', 'w-40 max-w-full'] },
  { own: true, nameWidth: 'w-24', lineWidths: ['w-48 max-w-full'] },
  { own: false, nameWidth: 'w-32', lineWidths: ['w-64 max-w-full', 'w-52 max-w-full'] },
  { own: true, nameWidth: 'w-20', lineWidths: ['w-44 max-w-full', 'w-28 max-w-full'] },
];

@Component({
  selector: 'app-message-skeleton',
  standalone: true,
  template: `
    <div class="flex flex-col" role="status" aria-label="Nachrichten werden geladen">
      @for (row of rows(); track $index) {
        <div class="chat_message gap-2 flex flex-col relative py-6 my-2">
          <div class="flex gap-2" [class.flex-row-reverse]="row.own">
            <div class="size-[70px] rounded-full shrink-0 skeleton-shimmer" aria-hidden="true"></div>
            <div class="flex flex-col gap-2 min-w-0 max-w-[75%]" [class.items-end]="row.own">
              <div class="flex items-center gap-6" [class.flex-row-reverse]="row.own">
                <div class="h-[18px] rounded-md skeleton-shimmer" [class]="row.nameWidth"></div>
                <div class="h-[14px] w-10 rounded-md skeleton-shimmer"></div>
              </div>
              <div
                class="flex flex-col gap-2 p-[16px]"
                [style.background-color]="row.own ? 'rgba(121, 126, 243, 1)' : 'rgba(236, 238, 254, 1)'"
                [style.border-radius]="row.own ? '24px 0 24px 24px' : '0 24px 24px 24px'"
              >
                @for (widthClass of row.lineWidths; track $index) {
                  <div
                    class="h-4 rounded-md"
                    [class]="widthClass + ' ' + (row.own ? 'skeleton-shimmer-on-accent' : 'skeleton-shimmer')"
                  ></div>
                }
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class MessageSkeleton {
  /** Number of symbolic skeleton messages to display. */
  readonly count = input<number>(4);

  protected readonly rows = computed<SkeletonRow[]>(() =>
    Array.from({ length: this.count() }, (_, index) => SKELETON_PATTERNS[index % SKELETON_PATTERNS.length]),
  );
}
