import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-add-user-in-add-channel-dialog',
  imports: [FormsModule],
  templateUrl: './add-user-in-add-channel-dialog.html',
  styleUrl: './add-user-in-add-channel-dialog.css',

  
})
export class AddUserInAddChannelDialog {

  @Input() channelName = ''
  @Output() closed = new EventEmitter<void>()

  addMode: 'all' | 'specific' = 'all'
}
