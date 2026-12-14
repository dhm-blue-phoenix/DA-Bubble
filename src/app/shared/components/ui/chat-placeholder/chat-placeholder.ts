import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { Profile } from '../../../interfaces/profile';
import { SignalChannel } from '../../../interfaces/db/db-channels';
import { Avatar } from '../avatar/avatar';
import { delayedLoading } from '../../../services/delayed-loading';

@Component({
  selector: 'app-chat-placeholder',
  imports: [Avatar],
  templateUrl: './chat-placeholder.html',
  styleUrl: './chat-placeholder.css',
})
export class ChatPlaceholder {
  private readonly profileValue = signal<Profile | null>(null)
  @Input() set profile(value: Profile | null) {
    this.profileValue.set(value)
  }
  get profile(): Profile | null {
    return this.profileValue()
  }
  @Input() isSelfChat = false
  @Input() type: 'channel' | 'chat' | 'search' | null = null
  @Input() channel: SignalChannel = null
  @Output() openProfile = new EventEmitter<Profile>()
  showProfileLoading = delayedLoading(() => !this.profileValue())

  openUserProfile(): void {
    if (this.profile) this.openProfile.emit(this.profile)
  }
}
