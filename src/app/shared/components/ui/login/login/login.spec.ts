import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Login } from './login';
import { Database } from '../../../../services/db';

describe('Login loading states', () => {
  it('disables buttons immediately and shows the spinner only after 1.5 seconds', async () => {
    let resolveLogin!: (value: boolean) => void;
    const loginPromise = new Promise<boolean>((resolve) => {
      resolveLogin = resolve;
    });

    const mockDatabase = {
      login: vi.fn().mockReturnValue(loginPromise),
      loginWithGoogle: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: Database, useValue: mockDatabase },
      ],
    });

    const fixture = TestBed.createComponent(Login);
    const component = fixture.componentInstance;
    component.login_Data.email = 'user@example.com';
    component.login_Data.password = 'secret123';
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const submitButton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    const guestButton = buttons.find((btn) => btn.textContent?.includes('Gäste-Login'))!;

    expect(submitButton.disabled).toBe(false);
    expect(guestButton.disabled).toBe(false);

    vi.useFakeTimers();
    try {
      const pending = component.login();
      fixture.detectChanges();

      expect(submitButton.disabled).toBe(true);
      expect(guestButton.disabled).toBe(true);
      expect(submitButton.querySelector('span')?.classList.contains('invisible')).toBe(false);
      expect(submitButton.querySelector('app-spinner')).toBeNull();

      vi.advanceTimersByTime(1500);
      fixture.detectChanges();
      expect(submitButton.querySelector('span')?.classList.contains('invisible')).toBe(true);
      expect(submitButton.querySelector('app-spinner')).toBeTruthy();

      resolveLogin(false);
      await pending;
      fixture.detectChanges();

      expect(submitButton.disabled).toBe(false);
      expect(guestButton.disabled).toBe(false);
      expect(submitButton.querySelector('span')?.classList.contains('invisible')).toBe(false);
      expect(submitButton.querySelector('app-spinner')).toBeNull();
      expect(component.error_Massage()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
