import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserFeedback } from '../user-feedback/user-feedback';
import { Database } from '../../../../services/db';
import { Spinner } from '../../spinner/spinner';
import { delayedLoading } from '../../../../services/delayed-loading';

@Component({
  selector: 'app-forgot-password',
  imports: [RouterLink, FormsModule, UserFeedback, Spinner],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
})
export class ForgotPassword {

  db = inject(Database);
  send_email = '';
  show_feedback = signal(false);
  loading = signal(false);
  showLoading = delayedLoading(this.loading);

  async sending_mail() {
    if (this.loading()) return;
    this.loading.set(true);
    try {
      await this.db.sendEmailForPasswordReset(this.send_email);
      this.show_feedback.set(true);
      this.send_email = '';
      setTimeout(() => this.show_feedback.set(false), 3000);
    } catch {
      console.warn('email not sending at: ' + this.send_email);
    } finally {
      this.loading.set(false);
    }
  }
}
