import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ChatPlaceholder } from './chat-placeholder';
import { Profile } from '../../../interfaces/profile';

describe('ChatPlaceholder profile navigation', () => {
  const profile: Profile = {
    id: 'profile-1',
    email: 'bernd@example.com',
    name: 'Bernd Friedrich',
    created_at: '2026-01-01T00:00:00.000Z',
    status: 'online',
    avatar: '1',
  };

  it('emits the direct-message partner profile from the placeholder name', () => {
    TestBed.configureTestingModule({
      imports: [ChatPlaceholder],
    });
    const fixture = TestBed.createComponent(ChatPlaceholder);
    fixture.componentRef.setInput('profile', profile);
    fixture.componentRef.setInput('type', 'chat');
    fixture.componentRef.setInput('isSelfChat', false);
    const openProfile = vi.fn();
    fixture.componentInstance.openProfile.subscribe(openProfile);
    fixture.detectChanges();

    const nameButton = fixture.nativeElement.querySelector(
      'button[aria-label="Profil von Bernd Friedrich öffnen"]',
    ) as HTMLButtonElement;
    nameButton.click();

    expect(openProfile).toHaveBeenCalledWith(profile);
  });
});
