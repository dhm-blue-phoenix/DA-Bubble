import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SignalChannel } from '../../../../interfaces/db/db-channels';
import { Profile } from '../../../../interfaces/profile';
import { Spinner } from '../../spinner/spinner';
import { delayedLoading } from '../../../../services/delayed-loading';
import { Database } from '../../../../services/db';


@Component({
  selector: 'app-edit-channel-dialog',
  imports: [FormsModule, Spinner],
  templateUrl: './edit-channel-dialog.html',
  styleUrl: './edit-channel-dialog.css',
})
export class EdithannelDialog implements OnChanges {
  private readonly _channelCreator = signal<Profile | null>(null)
  @Input() set channelCreator(value: Profile | null) {
    this._channelCreator.set(value)
  }
  get channelCreator(): Profile | null {
    return this._channelCreator()
  }
  @Input() saving = false
  @Input() showSaving = false
  @Input() leaving = false
  @Input() showLeaving = false
  @Output() closed = new EventEmitter<void>()
  @Output() save = new EventEmitter<{ name: string; description: string }>()
  @Output() leave = new EventEmitter<void>()

  db = inject(Database)

  editingName = false
  editingDescription = false
  activeSaveTarget: 'name' | 'description' | null = null
  nameDraft = ''
  descriptionDraft = ''

  private readonly _channelInfo = signal<SignalChannel>(null)
  showChannelLoading = delayedLoading(() => !this._channelInfo())
  showCreatorLoading = delayedLoading(() => !this._channelCreator())

  @Input() set channelInfo(value: SignalChannel) {
    this._channelInfo.set(value)
    if (!this.editingName) this.nameDraft = value?.name ?? ''
    if (!this.editingDescription) this.descriptionDraft = value?.description ?? ''
  }
  get channelInfo(): SignalChannel {
    return this._channelInfo()
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['saving'] && changes['saving'].previousValue === true && !this.saving) {
      if (this.activeSaveTarget === 'name') this.editingName = false
      if (this.activeSaveTarget === 'description') this.editingDescription = false
      this.activeSaveTarget = null
    }
  }

  toggleEditName() {
    if (this.saving || this.leaving) return
    if (this.editingName) {
      if (this.channel_exist) return
      this.activeSaveTarget = 'name'
      this.save.emit({ name: this.nameDraft, description: this.descriptionDraft })
      return
    }
    this.editingName = true
  }

  toggleEditDescription() {
    if (this.saving || this.leaving) return
    if (this.editingDescription) {
      this.activeSaveTarget = 'description'
      this.save.emit({ name: this.nameDraft, description: this.descriptionDraft })
      return
    }
    this.editingDescription = true
  }

  get channel_exist(): boolean {
    const name = this.nameDraft.trim().toLowerCase()
    if (!name) return false
    return this.db.channels().some(channel =>
      channel.id !== this.channelInfo?.id && channel.name.trim().toLowerCase() === name)
  }
}
