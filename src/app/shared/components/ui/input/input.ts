import { Component, Output, EventEmitter, CUSTOM_ELEMENTS_SCHEMA, inject, PLATFORM_ID, viewChild, ElementRef, afterNextRender, Input as AngularInput, OnChanges, SimpleChanges } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { EmojiClickEvent } from 'emoji-picker-element/shared';
import { MentionService, MentionController } from '../../../services/mention';
import { SelectionSuggestions } from '../selection-suggestions/selection-suggestions';
import { DraftCache } from '../../../services/draft-cache';
import { Spinner } from '../spinner/spinner';

@Component({
  selector: 'app-input',
  imports: [FormsModule, SelectionSuggestions, Spinner],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './input.html',
  styleUrl: './input.css',
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class Input implements OnChanges {
  @Output() sent = new EventEmitter<string>()
  @AngularInput() cacheKey = ''
  @AngularInput() sending = false
  @AngularInput() showSending = false

  emoji_Dialog = false
  emojiWrapper = viewChild<ElementRef<HTMLElement>>('emojiWrapper')
  emojiButton = viewChild<ElementRef<HTMLElement>>('emojiButton')
  composerInput = viewChild<ElementRef<HTMLElement>>('composerInput')
  atButton = viewChild<ElementRef<HTMLElement>>('atButton')
  mention: MentionController = inject(MentionService).createController()
  private readonly draftCache = inject(DraftCache)
  private activeCacheKey = ''

  constructor() {
    afterNextRender(() => this.focus()) 
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      import('emoji-picker-element')
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['cacheKey']) return
    this.saveDraft()
    this.activeCacheKey = this.cacheKey
    this.mention.text = this.activeCacheKey
      ? this.draftCache.get(this.activeCacheKey)
      : ''
    this.mention.trigger.set(null)
  }

  onComposerInput(input: HTMLInputElement): void {
    this.mention.onInput(input)
    this.saveDraft()
  }

  send() {
    if (this.sending || !this.mention.text.trim()) return
    this.sent.emit(this.mention.text)
    this.draftCache.clear(this.activeCacheKey)
    this.mention.text = ''
    this.mention.trigger.set(null)
    this.mention.selectedProfile = null
    this.mention.selectedChannel = null
  }

  toggle_Emoji() {
    this.emoji_Dialog = !this.emoji_Dialog
  }

  addEmoji(event: EmojiClickEvent) {
    if (event.detail.unicode) this.mention.text += event.detail.unicode
    this.saveDraft()
    this.emoji_Dialog = false
  }

  onDocumentClick(event: MouseEvent) {
    if (!this.emoji_Dialog) return
    const target = event.target as Node
    if (this.emojiWrapper()?.nativeElement.contains(target)) return
    if (this.emojiButton()?.nativeElement.contains(target)) return
    this.emoji_Dialog = false
  }

  onComposerBlur() {
    setTimeout(() => {
      const active = document.activeElement
      if (active === this.composerInput()?.nativeElement) return
      if (active === this.atButton()?.nativeElement) return
      this.mention.trigger.set(null)
    }, 150)
  }

  trigger_at() {
    if (this.mention.trigger()?.trigger === '@') {
      this.mention.trigger.set(null)
    } else {
      this.mention.trigger.set({ trigger: '@', query: '', start: this.mention.text.length })
    }
  }

  private saveDraft(): void {
    if (this.activeCacheKey) this.draftCache.set(this.activeCacheKey, this.mention.text)
  }

  focus() {
  this.composerInput()?.nativeElement.focus()
}
}
