import { TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { vi } from 'vitest';
import { HeaderComponent } from './header-component';
import { Database } from '../../../services/db';
import { ActiveService } from '../../../services/set_aktiv_service';
import { MentionService } from '../../../services/mention';
import { Profile } from '../../../interfaces/profile';

describe('HeaderComponent search compose', () => {
  let profilesSignal: WritableSignal<Profile[]>;
  let channelsSignal: WritableSignal<{ id: string; name: string }[]>;

  const profile: Profile = {
    id: 'profile-1',
    email: 'bernd@example.com',
    name: 'Bernd Friedrich',
    created_at: '2026-01-01T00:00:00.000Z',
    status: 'online',
    avatar: '1',
  };

  beforeEach(() => {
    profilesSignal = signal([profile]);
    channelsSignal = signal([]);
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        MentionService,
        { provide: Database, useValue: {
          profiles: profilesSignal,
          channels: channelsSignal,
          getCurrentUserId: () => 'current-user',
          searchMsg: vi.fn().mockResolvedValue([]),
        } },
        { provide: ActiveService, useValue: {} },
        { provide: Router, useValue: { navigate: vi.fn(), url: '/' } },
        { provide: Location, useValue: { getState: () => null } },
      ],
    });
  });

  it('opens a selected @ user and clears the search input when no message follows', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const openSelection = vi.fn();
    const sendMessage = vi.fn();
    component.openSelection.subscribe(openSelection);
    component.sendSearchMessage.subscribe(sendMessage);

    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '@ber';
    input.dispatchEvent(new Event('input'));
    component.mention.trigger.set({ trigger: '@', query: 'ber', start: 0 });
    component.onSelectProfile(profile);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(openSelection).toHaveBeenCalledWith({
      type: 'chat',
      id: profile.id,
    });
    expect(sendMessage).not.toHaveBeenCalled();
    expect(input.value).toBe('');
  });

  it('sends the exact message typed after selecting @blue in the DOM input', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const sendMessage = vi.fn();
    component.sendSearchMessage.subscribe(sendMessage);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '@blue meine nachricht';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'e' }));
    component.mention.trigger.set({ trigger: '@', query: 'blue', start: 0 });
    component.onSelectProfile(profile);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(sendMessage).toHaveBeenCalledWith({
      type: 'chat',
      id: profile.id,
      content: 'meine nachricht',
    });
    expect(input.value).toBe('');
  });

  it('sends a selected @BLUE with two spaces before the message', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const sendMessage = vi.fn();
    component.sendSearchMessage.subscribe(sendMessage);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '@BLUE  test';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'E' }));
    component.mention.trigger.set({ trigger: '@', query: 'BLUE', start: 0 });
    component.onSelectProfile({ ...profile, name: 'BLUE' });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(sendMessage).toHaveBeenCalledWith({
      type: 'chat',
      id: profile.id,
      content: 'test',
    });
    await fixture.whenStable();
    expect(input.value).toBe('');

  });

  it('sends a directly typed @BLUE  test without selecting a dropdown entry', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const sendMessage = vi.fn();
    component.sendSearchMessage.subscribe(sendMessage);
    profilesSignal.set([{ ...profile, name: 'BLUE' }]);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '@BLUE  test';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 't' }));
    fixture.detectChanges();

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();

    expect(sendMessage).toHaveBeenCalledWith({
      type: 'chat',
      id: profile.id,
      content: 'test',
    });
    await fixture.whenStable();
    expect(input.value).toBe('');
  });

  it('opens a selected # channel and clears the search input when no message follows', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const openSelection = vi.fn();
    const sendMessage = vi.fn();
    component.openSelection.subscribe(openSelection);
    component.sendSearchMessage.subscribe(sendMessage);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '#ent';
    input.dispatchEvent(new Event('input'));
    component.mention.trigger.set({ trigger: '#', query: 'ent', start: 0 });
    component.onSelectChannel({ id: 'channel-1', name: 'entwicklung' });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(openSelection).toHaveBeenCalledWith({
      type: 'channel',
      id: 'channel-1',
    });
    expect(sendMessage).not.toHaveBeenCalled();
    expect(input.value).toBe('');
  });

  it('sends a selected # channel with a message and clears the search input', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const sendMessage = vi.fn();
    component.sendSearchMessage.subscribe(sendMessage);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '#entwicklung Update';
    input.dispatchEvent(new Event('input'));
    component.mention.trigger.set({ trigger: '#', query: 'entwicklung', start: 0 });
    component.onSelectChannel({ id: 'channel-1', name: 'entwicklung' });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(sendMessage).toHaveBeenCalledWith({
      type: 'channel',
      id: 'channel-1',
      content: 'Update',
    });
    expect(input.value).toBe('');
  });

  it('sends a directly typed #entwicklung  test without selecting a dropdown entry', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const sendMessage = vi.fn();
    component.sendSearchMessage.subscribe(sendMessage);
    channelsSignal.set([{ id: 'channel-1', name: 'entwicklung' }]);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '#entwicklung  test';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 't' }));
    fixture.detectChanges();

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();

    expect(sendMessage).toHaveBeenCalledWith({
      type: 'channel',
      id: 'channel-1',
      content: 'test',
    });
    await fixture.whenStable();
    expect(input.value).toBe('');
  });
});
