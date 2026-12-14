import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class DraftCache {
  private readonly drafts = new Map<string, string>();

  get(key: string): string {
    return this.drafts.get(key) ?? '';
  }

  set(key: string, value: string): void {
    if (value) this.drafts.set(key, value);
    else this.drafts.delete(key);
  }

  clear(key: string): void {
    this.drafts.delete(key);
  }
}
