import { Component, Input, Output, EventEmitter, inject, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Profile } from '../../../../interfaces/profile';
import { Router } from '@angular/router';
import { Avatar } from '../../avatar/avatar';
import { Spinner } from '../../spinner/spinner';

@Component({
  selector: 'app-user-profile-dialog',
  imports: [FormsModule, Avatar, Spinner],
  templateUrl: './user-profile-dialog.html',
  styleUrl: './user-profile-dialog.css',
})
export class UserProfileDialog implements OnChanges {
  private readonly router: Router = inject(Router);

  @Input() profile: Profile | null = null;
  @Input() saving = false;
  @Input() showSaving = false;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<string>();

  editing = false;
  nameDraft = '';
  submitted = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['saving'] && changes['saving'].previousValue === true && !this.saving) {
      this.editing = false;
    }
  }

  toggleEdit() {
    this.nameDraft = this.profile?.name ?? '';
    this.editing = true;
  }

  cancelEdit() {
    if (this.saving) return;
    this.editing = false;
  }

  saveEdit() {
    if (this.saving) return;
    this.save.emit(this.nameDraft);
  }

  public openAvatarDialog(): void {
    this.router.navigate(['select-avatar'], {
      state: { event: 'change_avatar' },
    });
  }
}
