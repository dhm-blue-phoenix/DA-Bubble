import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SignalChannel } from '../../../../interfaces/db/db-channels';
import { Profile } from '../../../../interfaces/profile';
import { Spinner } from '../../spinner/spinner';

@Component({
  selector: 'app-edit-channel-dialog',
  imports: [FormsModule, Spinner],
  templateUrl: './edit-channel-dialog.html',
  styleUrl: './edit-channel-dialog.css',
})
export class EdithannelDialog implements OnChanges {
  @Input() channelCreator: Profile | null = null
  @Input() saving = false
  @Input() leaving = false
  @Output() closed = new EventEmitter<void>()
  @Output() save = new EventEmitter<{ name: string; description: string }>()
  @Output() leave = new EventEmitter<void>()

  editingName = false
  editingDescription = false
  activeSaveTarget: 'name' | 'description' | null = null
  nameDraft = ''
  descriptionDraft = ''

  private _channelInfo: SignalChannel = null

  @Input() set channelInfo(value: SignalChannel) {
    this._channelInfo = value
    if (!this.editingName) this.nameDraft = value?.name ?? ''
    if (!this.editingDescription) this.descriptionDraft = value?.description ?? ''
  }
  get channelInfo(): SignalChannel {
    return this._channelInfo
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
}
