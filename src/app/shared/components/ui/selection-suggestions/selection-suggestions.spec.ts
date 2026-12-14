import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SelectionSuggestions } from './selection-suggestions';
import { Profile } from '../../../interfaces/profile';

describe('SelectionSuggestions keyboard selection', () => {
  const profile: Profile = {
    id: 'profile-1',
    email: 'bernd@example.com',
    name: 'Bernd Friedrich',
    created_at: '2026-01-01T00:00:00.000Z',
    status: 'online',
    avatar: '1',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SelectionSuggestions],
    });
  });

  it('confirms a profile suggestion with Enter', () => {
    const fixture = TestBed.createComponent(SelectionSuggestions);
    fixture.componentRef.setInput('type', 'member');
    fixture.componentRef.setInput('profiles', [profile]);
    const selectProfile = vi.fn();
    fixture.componentInstance.selectProfile.subscribe(selectProfile);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    }));

    expect(selectProfile).toHaveBeenCalledWith(profile);
  });

  it('confirms a channel suggestion with Enter', () => {
    const fixture = TestBed.createComponent(SelectionSuggestions);
    const channel = { id: 'channel-1', name: 'entwicklung' };
    fixture.componentRef.setInput('type', 'channel');
    fixture.componentRef.setInput('channels', [channel]);
    const selectChannel = vi.fn();
    fixture.componentInstance.selectChannel.subscribe(selectChannel);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    }));

    expect(selectChannel).toHaveBeenCalledWith(channel);
  });

  it('navigates to a profile suggestion with Space', () => {
    const fixture = TestBed.createComponent(SelectionSuggestions);
    fixture.componentRef.setInput('type', 'member');
    fixture.componentRef.setInput('profiles', [profile]);
    const navigateProfile = vi.fn();
    fixture.componentInstance.navigateProfile.subscribe(navigateProfile);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Space',
      code: 'Space',
      bubbles: true,
      cancelable: true,
    }));

    expect(navigateProfile).toHaveBeenCalledWith(profile);
  });

  it('navigates to a channel suggestion with Space', () => {
    const fixture = TestBed.createComponent(SelectionSuggestions);
    const channel = { id: 'channel-1', name: 'entwicklung' };
    fixture.componentRef.setInput('type', 'channel');
    fixture.componentRef.setInput('channels', [channel]);
    const navigateChannel = vi.fn();
    fixture.componentInstance.navigateChannel.subscribe(navigateChannel);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Space',
      code: 'Space',
      bubbles: true,
      cancelable: true,
    }));

    expect(navigateChannel).toHaveBeenCalledWith(channel);
  });
});
