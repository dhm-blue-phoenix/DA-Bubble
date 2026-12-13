import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Profile } from '../../../interfaces/profile';
import { ChannelIdAndName } from '../../../interfaces/db/db-channels';
import { Avatar } from '../avatar/avatar';

@Component({
  selector: 'app-selection-suggestions',
  imports: [Avatar],
  templateUrl: './selection-suggestions.html',
  styleUrl: './selection-suggestions.css',
})
export class SelectionSuggestions {
  @Input() type: 'member' | 'channel' = 'member'
  @Input() profiles: Profile[] = []
  @Input() channels: ChannelIdAndName[] = []
  @Input() direction: 'up' | 'down' = 'down'
  @Input() fullWidth = false

  @Output() selectProfile = new EventEmitter<Profile>()
  @Output() selectChannel = new EventEmitter<ChannelIdAndName>()
  @Output() navigateProfile = new EventEmitter<Profile>()
  @Output() navigateChannel = new EventEmitter<ChannelIdAndName>()

  onProfileKeydown(event: KeyboardEvent, profile: Profile): void {
    if (event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      this.selectProfile.emit(profile)
      return
    }
    if (this.isSpaceKey(event)) {
      event.preventDefault()
      event.stopPropagation()
      this.navigateProfile.emit(profile)
    }
  }

  onChannelKeydown(event: KeyboardEvent, channel: ChannelIdAndName): void {
    if (event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      this.selectChannel.emit(channel)
      return
    }
    if (this.isSpaceKey(event)) {
      event.preventDefault()
      event.stopPropagation()
      this.navigateChannel.emit(channel)
    }
  }

  private isSpaceKey(event: KeyboardEvent): boolean {
    return event.key === ' ' || event.key === 'Spacebar' || event.code === 'Space'
  }
}
