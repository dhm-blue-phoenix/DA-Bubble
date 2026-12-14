import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { Database } from '../../../../services/db';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../../../environment/environment';
import { Spinner } from '../../spinner/spinner';
import { delayedLoading } from '../../../../services/delayed-loading';

@Component({
  selector: 'app-login',
  imports: [RouterLink, FormsModule, Spinner],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  db: Database = inject(Database);
  router = inject(Router);

  login_Data = {
    email: '',
    password: '',
  };

  error_Massage = signal(false);
  loadingLogin = signal(false);
  loadingGuest = signal(false);
  loadingGoogle = signal(false);
  showLoginLoading = delayedLoading(this.loadingLogin);
  showGuestLoading = delayedLoading(this.loadingGuest);
  showGoogleLoading = delayedLoading(this.loadingGoogle);
  isBusy = computed(() => this.loadingLogin() || this.loadingGuest() || this.loadingGoogle());

  public async googleLogin(): Promise<void> {
    if (this.isBusy()) return;
    this.loadingGoogle.set(true);
    try {
      await this.db.loginWithGoogle();
    } finally {
      this.loadingGoogle.set(false);
    }
  }

  async login(): Promise<void> {
    if (this.isBusy()) return;
    this.loadingLogin.set(true);
    try {
      const login = await this.db.login(this.login_Data.email, this.login_Data.password);
      this.error_Massage.set(!login);
    } finally {
      this.loadingLogin.set(false);
    }
  }

  async login_as_guest(): Promise<void> {
    if (this.isBusy()) return;
    this.loadingGuest.set(true);
    try {
      await this.db.login(environment.guest_email, environment.guest_password);
    } finally {
      this.loadingGuest.set(false);
    }
  }
}
