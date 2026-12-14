import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Chat } from '../chat/chat';
import { Message } from '../../../interfaces/messages';
import { Profile } from '../../../interfaces/profile';
import { ChannelIdAndName } from '../../../interfaces/db/db-channels';
import { MessageSkeleton } from '../message-skeleton/message-skeleton';

@Component({
  selector: 'app-thread',
  imports: [Chat, MessageSkeleton],
  templateUrl: './thread.html',
  styleUrl: './thread.css',
})
export class Thread {
  @Input() rootMessage: Message | null = null
  @Input() rootSender?: Profile
  @Input() profiles: Profile[] = []
  @Input() channels: ChannelIdAndName[] = []
  @Input() rootDateLabel = ''
  @Input() messages: { message: Message; sender?: Profile; showSeparator: boolean; dateLabel: string }[] = []
  @Input() searchResultHighlightId: string | null = null
  @Input() loading = false
  @Input() rootLoading = false
  @Output() openProfile = new EventEmitter<Profile>()
  @Output() openChannel = new EventEmitter<ChannelIdAndName>()
}
