import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { LoginComponent } from './login-component';

describe('LoginComponent intro', () => {
  it('does not show the start animation when changing an avatar from the workspace', () => {
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: Router, useValue: { url: '/select-avatar' } },
        { provide: Location, useValue: { getState: () => ({ event: 'change_avatar' }) } },
      ],
    });

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.animation).toBe(false);
  });

  it('still shows the start animation on a normal login route', () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: Router, useValue: { url: '/' } },
        { provide: Location, useValue: { getState: () => null } },
      ],
    });
    TestBed.overrideComponent(LoginComponent, { set: { template: '' } });

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.animation).toBe(true);
    vi.runAllTimers();
    vi.useRealTimers();
  });
});
