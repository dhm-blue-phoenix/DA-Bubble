import { Component, inject, Input, Output, EventEmitter, signal, WritableSignal, viewChild, ElementRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Message } from '../../../interfaces/messages'
import { Profile } from '../../../interfaces/profile';
import { Database } from '../../../services/db';
import { MessageActions } from '../message-actions/message-actions';
import { MessageReactions } from '../message-reactions/message-reactions';
import { delayedLoading } from '../../../services/delayed-loading';
import { ChannelIdAndName } from '../../../interfaces/db/db-channels';
import { Avatar } from '../avatar/avatar';
import { Spinner } from '../spinner/spinner';

interface MessageSegment {
  text: string;
  profile?: Profile;
  channel?: ChannelIdAndName;
}

interface MentionCandidate {
  prefix: '@' | '#';
  name: string;
  profile?: Profile;
  channel?: ChannelIdAndName;
}

@Component({
  selector: 'app-chat',
  imports: [DatePipe, FormsModule, MessageActions, MessageReactions, Avatar, Spinner],
  templateUrl: './chat.html',
  styleUrl: './chat.css',
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class Chat {
  @Input() message!: Message
  private readonly senderValue = signal<Profile | undefined>(undefined)
  @Input() set sender(value: Profile | undefined) {
    this.senderValue.set(value)
  }
  get sender(): Profile | undefined {
    return this.senderValue()
  }
  @Input() profiles: Profile[] = []
  @Input() channels: ChannelIdAndName[] = []
  @Input() context: 'channel' | 'chat' | 'thread' = 'channel'
  @Input() showSeparator = false
  @Input() dateLabel = ''
  @Input() searchResultHighlight = false

  @Output() openThread = new EventEmitter<string>()
  @Output() openProfile = new EventEmitter<Profile>()
  @Output() openChannel = new EventEmitter<ChannelIdAndName>()

  db = inject(Database)

  editing = false
  editDraft = ''
  savingEdit = signal(false)
  showSavingEdit = delayedLoading(this.savingEdit)

  actionsOpen: WritableSignal<boolean> = signal(false)
  messageEl = viewChild<ElementRef<HTMLElement>>('messageEl')
  showSenderLoading = delayedLoading(() => !this.senderValue())

  toggleActions() {
    this.actionsOpen.update(open => !open)
  }

  onMessageKeydown(event: KeyboardEvent) {
    if (event.target !== this.messageEl()?.nativeElement) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    this.toggleActions()
  }

  onDocumentClick(event: MouseEvent) {
    if (!this.actionsOpen()) return
    const target = event.target as Node
    if (this.messageEl()?.nativeElement.contains(target)) return
    this.actionsOpen.set(false)
  }

  isOwnMessage(): boolean {
    return this.message.sender_id === this.db.getCurrentUserId()
  }

  isThread(): boolean {
    return this.context === 'thread'
  }

  startEdit() {
    this.editDraft = this.message.content
    this.editing = true
  }

  cancelEdit() {
    this.editing = false
  }

  async saveEdit() {
    if (this.savingEdit() || this.editDraft.trim() === '')
      return
    this.savingEdit.set(true)
    try {
      await this.db.editMsg(this.message.id, this.editDraft)
      this.editing = false
    } finally {
      this.savingEdit.set(false)
    }
  }

  async react(emoji: number) {
    await this.db.toggleReaction(this.message.id, this.db.getCurrentUserId(), String(emoji))
  }

  openMentionProfile(event: MouseEvent, profile: Profile): void {
    event.stopPropagation()
    this.openProfile.emit(profile)
  }

  openSenderProfile(event: MouseEvent): void {
    event.stopPropagation()
    if (this.sender) this.openProfile.emit(this.sender)
  }

  openMentionChannel(event: MouseEvent, channel: ChannelIdAndName): void {
    event.stopPropagation()
    this.openChannel.emit(channel)
  }

  messageSegments(): MessageSegment[] {
    const content = this.message.content
    const candidates: MentionCandidate[] = [
      ...this.profiles
        .filter(profile => profile.name.trim())
        .map(profile => ({ prefix: '@' as const, name: profile.name, profile })),
      ...this.channels
        .filter(channel => channel.name.trim())
        .map(channel => ({ prefix: '#' as const, name: channel.name, channel })),
    ].sort((first, second) => second.name.length - first.name.length)
    const segments: MessageSegment[] = []
    let segmentStart = 0
    let searchStart = 0

    while (searchStart < content.length) {
      const mentionStart = content.indexOf('@', searchStart)
      const channelStart = content.indexOf('#', searchStart)
      const start = mentionStart < 0
        ? channelStart
        : channelStart < 0
          ? mentionStart
          : Math.min(mentionStart, channelStart)
      if (start < 0) break

      const previousCharacter = content[start - 1]
      if (previousCharacter && /[\p{L}\p{N}_]/u.test(previousCharacter)) {
        searchStart = start + 1
        continue
      }

      const candidate = candidates.find(item => {
        const prefix = content[start]
        if (prefix !== item.prefix) return false
        const nameStart = start + 1
        const nameEnd = nameStart + item.name.length
        const matchesName = content.slice(nameStart, nameEnd).toLocaleLowerCase()
          === item.name.toLocaleLowerCase()
        const nextCharacter = content[nameEnd]
        return matchesName && (!nextCharacter || !/[\p{L}\p{N}_]/u.test(nextCharacter))
      })
      if (!candidate) {
        searchStart = start + 1
        continue
      }

      if (start > segmentStart) segments.push({ text: content.slice(segmentStart, start) })
      segments.push({
        text: content.slice(start, start + 1 + candidate.name.length),
        profile: candidate.profile,
        channel: candidate.channel,
      })
      segmentStart = start + 1 + candidate.name.length
      searchStart = segmentStart
    }

    if (segmentStart < content.length || segments.length === 0) {
      segments.push({ text: content.slice(segmentStart) })
    }
    return segments
  }
}
