import { Component, inject } from '@angular/core';
import { LoginHeader } from '../../ui/login/login-header/login-header';
import { LoginFooter } from '../../ui/login/login-footer/login-footer';
import { Router, RouterOutlet, RouterLink } from '@angular/router';
import { Location } from '@angular/common';

let introPlayed = false;

@Component({
  selector: 'app-login-component',
  imports: [LoginHeader, LoginFooter, RouterOutlet, RouterLink],
  templateUrl: './login-component.html',
  styleUrl: './login-component.css',
})
export class LoginComponent {

  private router = inject(Router);
  private location = inject(Location);

  animation = false

  get isLoginRoot(): boolean {
    return this.router.url === '/'
  }

ngOnInit(){
  if (this.isAvatarChangeNavigation() || introPlayed) return
  introPlayed = true
  this.animation = true
  setTimeout(() => this.animation = false, 3000)
}

private isAvatarChangeNavigation(): boolean {
  const state: unknown = this.location.getState()
  return !!(
    state &&
    typeof state === 'object' &&
    'event' in state &&
    state.event === 'change_avatar'
  )
}
}
