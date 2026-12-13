import { isPlatformBrowser } from '@angular/common';
import { effect, inject, PLATFORM_ID, signal, Signal } from '@angular/core';

export function delayedLoading(source: () => boolean, delayMs = 1000): Signal<boolean> {
  const visible = signal(false);

  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return visible.asReadonly();
  }

  effect((onCleanup) => {
    if (!source()) {
      visible.set(false);
      return;
    }

    const timeout = setTimeout(() => visible.set(true), delayMs);
    onCleanup(() => clearTimeout(timeout));
  });

  return visible.asReadonly();
}
