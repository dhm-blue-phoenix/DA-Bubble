import { Component, Input, Output, EventEmitter, ElementRef, viewChild, AfterViewInit, OnChanges, SimpleChanges } from '@angular/core';
import { EdithannelDialog } from './edit-channel-dialog/edit-channel-dialog';
import { AddChannelDialog } from './add-channel-dialog/add-channel-dialog';
import { AddPeopleDialog } from './add-people-dialog/add-people-dialog';
import { MembersDialog } from './members-dialog/members-dialog';
import { ProfileDialog } from './profile-dialog/profile-dialog';
import { UserProfileDialog } from './user-profile-dialog/user-profile-dialog';
import { SignalChannel } from '../../../interfaces/db/db-channels';
import { Profile } from '../../../interfaces/profile';
import { AddUserInAddChannelDialog } from './add-user-in-add-channel-dialog/add-user-in-add-channel-dialog';

@Component({
  selector: 'app-dialogs',
  imports: [EdithannelDialog, AddChannelDialog, AddPeopleDialog, MembersDialog, ProfileDialog, UserProfileDialog, AddUserInAddChannelDialog],
  templateUrl: './dialogs.html',
  styleUrl: './dialogs.css',
})
export class Dialogs implements AfterViewInit, OnChanges {

  @Input() mode: 'editChannel' | 'addChannel' | 'addUser_in_addChannel' | 'addMember' | 'members' | 'userProfile' | 'profile' | null = null
  @Input() anchorRect: DOMRect | null = null
  @Input() channelInfo: SignalChannel = null
  @Input() channelCreator: Profile | null = null
  @Input() memberProfiles: Profile[] = []
  @Input() profileUser: Profile | null = null
  @Input() ownProfile: Profile | null = null
  @Input() savingChannel = false
  @Input() showSavingChannel = false
  @Input() leavingChannel = false
  @Input() showLeavingChannel = false
  @Input() savingProfile = false
  @Input() showSavingProfile = false
  @Input() newChannelName = ''

  @Output() closed = new EventEmitter<void>()
  @Output() save = new EventEmitter<{ name: string; description: string }>()
  @Output() leave = new EventEmitter<void>()
  @Output() addMember = new EventEmitter<void>()
  @Output() openProfile = new EventEmitter<Profile>()
  @Output() closedProfile = new EventEmitter<void>()
  @Output() message = new EventEmitter<string>()
  @Output() saveProfileName = new EventEmitter<string>()
  @Output() channelCreated = new EventEmitter<string>()

  dialogPanel = viewChild<ElementRef<HTMLDialogElement>>('dialogPanelRef')
  profileDialogPanel = viewChild<ElementRef<HTMLDialogElement>>('profileDialogPanelRef')

  ngAfterViewInit() {
    if (this.mode === 'profile') {
      this.openProfileDialog()
    } else {
      this.dialogPanel()?.nativeElement.showModal()
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['profileUser'] && this.profileUser && this.mode !== 'profile')
      queueMicrotask(() => this.profileDialogPanel()?.nativeElement.showModal())
    if (changes['mode'] && this.mode === 'profile' && this.profileUser)
      queueMicrotask(() => this.openProfileDialog())
  }

  private openProfileDialog(): void {
    const dialog = this.profileDialogPanel()?.nativeElement
    if (dialog && !dialog.open) dialog.showModal()
  }

  onBackdropClick(event: MouseEvent, dialog: HTMLDialogElement) {
    if (event.target === dialog) dialog.close()
  }

  private static readonly SIDE_DIALOG_WIDTH = 540

  get sideDialogTop(): number | null {
    if (!this.anchorRect || typeof window === 'undefined') return null
    return Math.min(this.anchorRect.bottom + 8, window.innerHeight - 100)
  }

  get sideDialogRight(): number | null {
    if (!this.anchorRect || typeof window === 'undefined') return null
    const raw = window.innerWidth - this.anchorRect.right
    const maxRight = window.innerWidth - Dialogs.SIDE_DIALOG_WIDTH - 8
    return Math.max(8, Math.min(raw, maxRight))
  }
}
