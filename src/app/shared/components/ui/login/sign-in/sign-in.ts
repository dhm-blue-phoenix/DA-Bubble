import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from "@angular/router";
import { Database } from '../../../../services/db';
import { FormsModule, NgForm } from '@angular/forms';
import { SignInService } from '../../../../services/singin_service';
import { Spinner } from '../../spinner/spinner';
import { delayedLoading } from '../../../../services/delayed-loading';


@Component({
  selector: 'app-sign-in',
  imports: [RouterLink, FormsModule, Spinner],
  templateUrl: './sign-in.html',
  styleUrl: './sign-in.css',
})
export class SignIn {
  private router: Router = inject(Router);

  db = inject(Database);
  signin = inject(SignInService);

  register_Data = {
    name: '',
    email: '',
    password: '',
  };

  checkbox = false;
  existEmail = signal(false);
  submitted = signal(false);
  loading = signal(false);
  showLoading = delayedLoading(this.loading);

  async setSignInData(ngForm: NgForm) {
    if (this.loading()) return;
    this.loading.set(true);
    try {
      this.existEmail.set(await this.db.checkExistEmailForNewUser(this.register_Data.email));
      this.submitted.set(true);
      if (ngForm.form.valid && !this.existEmail()) {
        this.signin.data.set({
          email: this.register_Data.email,
          password: this.register_Data.password,
          name: this.register_Data.name,
          avatar: '',
        });
        this.router.navigate(['/select-avatar']);
      }
    } finally {
      this.loading.set(false);
    }
  }

  public navigateRoute(route: String): void {
    this.router.navigate([`/legal/${route}`]);
  }
}
