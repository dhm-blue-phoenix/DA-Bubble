import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { Profile } from '../../../../interfaces/profile';
import { Avatar } from '../../avatar/avatar';
import { delayedLoading } from '../../../../services/delayed-loading';

@Component({
  selector: 'app-profile-dialog',
  imports: [Avatar],
  templateUrl: './profile-dialog.html',
  styleUrl: './profile-dialog.css',
})
export class ProfileDialog {
  private readonly profileValue = signal<Profile | null>(null)
  @Input() set profile(value: Profile | null) {
    this.profileValue.set(value)
  }
  get profile(): Profile | null {
    return this.profileValue()
  }
  @Output() closed = new EventEmitter<void>()
  @Output() message = new EventEmitter<string>()
  showProfileLoading = delayedLoading(() => !this.profileValue())

  sendMessage() {
    if (this.profile) this.message.emit(this.profile.id)
  }
}
