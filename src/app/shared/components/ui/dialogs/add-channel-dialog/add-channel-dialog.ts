import { Component, inject, Output, EventEmitter, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Database } from '../../../../services/db';
import { Spinner } from '../../spinner/spinner';
import { delayedLoading } from '../../../../services/delayed-loading';

@Component({
  selector: 'app-add-channel-dialog',
  imports: [FormsModule, Spinner],
  templateUrl: './add-channel-dialog.html',
  styleUrl: './add-channel-dialog.css',
})
export class AddChannelDialog {

  channel_name = ""
  channel_descritpion = ""
  channel_exist = false
  loading = signal(false)
  showLoading = delayedLoading(this.loading)
  db = inject(Database)

  @Output() closed = new EventEmitter<void>()
  @Output() created = new EventEmitter<string>()

  async add_new_Channel (){
    if (this.loading()) return
    this.loading.set(true)
    try{
      const success = await this.db.newChannel(this.db.getCurrentUserId(), this.channel_name, this.channel_descritpion)
      await this.db.getChannels(this.db.getCurrentUserId())
      if (success) 
        this.created.emit(this.channel_name)
      else
        this.channel_exist = true
    }
    catch{
      console.warn("Channel not create")
    } finally {
      this.loading.set(false)
    }
  }
}
