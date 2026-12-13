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

  it('keeps a selected @ user in the input so it can be deleted', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const openSelection = vi.fn();
    component.openSelection.subscribe(openSelection);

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

    expect(openSelection).not.toHaveBeenCalled();

    expect(input.value).toBe('@Bernd Friedrich ');

    input.value = '@';
    input.dispatchEvent(new Event('input'));
    component.mention.onInput(input);
    expect(component.mention.text).toBe('@');
  });

  it('navigates from a profile suggestion with Space and clears the input', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const openSelection = vi.fn();
    component.openSelection.subscribe(openSelection);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '@ber';
    input.dispatchEvent(new Event('input'));
    component.mention.trigger.set({ trigger: '@', query: 'ber', start: 0 });
    component.navigateProfile(profile);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(openSelection).toHaveBeenCalledWith({
      type: 'chat',
      id: profile.id,
    });
    expect(input.value).toBe('');
  });

  it('navigates from a channel suggestion with Space and clears the input', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const openSelection = vi.fn();
    component.openSelection.subscribe(openSelection);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '#ent';
    input.dispatchEvent(new Event('input'));
    component.mention.trigger.set({ trigger: '#', query: 'ent', start: 0 });
    component.navigateChannel({ id: 'channel-1', name: 'entwicklung' });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(openSelection).toHaveBeenCalledWith({
      type: 'channel',
      id: 'channel-1',
    });
    expect(input.value).toBe('');
  });

  it('confirms the first @ suggestion with Enter without navigating', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    profilesSignal.set([{ ...profile, id: 'profile-2', name: 'Julian' }]);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '@jul';
    input.dispatchEvent(new Event('input'));
    component.mention.trigger.set({ trigger: '@', query: 'jul', start: 0 });
    profilesSignal.set([{ ...profile, id: 'profile-2', name: 'Julian' }]);
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector('[role="search"]') as HTMLElement;
    const openSelection = vi.fn();
    component.openSelection.subscribe(openSelection);
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    wrapper.dispatchEvent(event);
    await fixture.whenStable();

    expect(event.defaultPrevented).toBe(true);
    expect(input.value).toBe('@Julian ');
    expect(openSelection).not.toHaveBeenCalled();
  });

  it('keeps Tab available for normal search result navigation', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    profilesSignal.set([{ ...profile, id: 'profile-2', name: 'Julian' }]);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '@jul';
    input.dispatchEvent(new Event('input'));
    component.mention.trigger.set({ trigger: '@', query: 'jul', start: 0 });

    const wrapper = fixture.nativeElement.querySelector('[role="search"]') as HTMLElement;
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    });
    wrapper.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });

  it('shows @bern suggestions and keeps the typed text editable', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    profilesSignal.set([{ ...profile, id: 'profile-2', name: 'Bernhard' }]);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '@bern';
    input.setSelectionRange(5, 5);
    input.dispatchEvent(new Event('input'));
    component.mention.onInput(input);

    expect(input.value).toBe('@bern');
    expect(component.mention.trigger()?.query).toBe('bern');
    expect(component.mention.profileSuggestions(true).map(profile => profile.name))
      .toContain('Bernhard');

    input.value = '@';
    input.dispatchEvent(new Event('input'));
    component.mention.onInput(input);
    expect(component.mention.text).toBe('@');
  });

  it('finds profile suggestions for a name containing a space', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    profilesSignal.set([{ ...profile, name: 'Bernhard Müller' }]);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '@Bernhard M';
    input.setSelectionRange(input.value.length, input.value.length);
    input.dispatchEvent(new Event('input'));
    component.mention.onInput(input);

    expect(component.mention.profileSuggestions(true).map(profile => profile.name))
      .toContain('Bernhard Müller');
  });

  it('uses the complete input text for search results when the cursor is in the middle', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const searchMsg = vi.fn().mockResolvedValue([]);
    component.db.searchMsg = searchMsg;
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = 'alpha beta';
    input.setSelectionRange(3, 3);
    input.dispatchEvent(new Event('input'));
    await component.onSearchFieldClick(input);

    expect(searchMsg).toHaveBeenCalledWith('alpha beta');
  });

  it('opens a focused search result with Enter and clears the search input', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const openChatById = vi.fn();
    component.openChatById.subscribe(openChatById);
    fixture.detectChanges();

    component.searchResults.set([{
      id: 'message-1',
      content: 'Hallo',
      label: 'Direktnachricht',
      senderName: 'Bernd Friedrich',
      date: '13.12.2026',
      type: 'chat',
      targetId: 'chat-1',
      threadId: null,
    }]);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = 'Hallo';
    input.dispatchEvent(new Event('input'));
    component.mention.onInput(input);

    const resultButton = fixture.nativeElement.querySelector(
      '.search_result_button',
    ) as HTMLButtonElement;
    resultButton.focus();
    resultButton.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    }));
    await fixture.whenStable();

    expect(openChatById).toHaveBeenCalledWith({
      chatId: 'chat-1',
      messageId: 'message-1',
      threadId: undefined,
    });
    expect(input.value).toBe('');
  });

  it('opens a focused channel search result with Enter and clears the search input', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const openSelection = vi.fn();
    component.openSelection.subscribe(openSelection);
    fixture.detectChanges();

    component.searchResults.set([{
      id: 'message-2',
      content: 'Update',
      label: '# entwicklung',
      senderName: 'Bernd Friedrich',
      date: '13.12.2026',
      type: 'channel',
      targetId: 'channel-1',
      threadId: null,
    }]);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = 'Update';
    input.dispatchEvent(new Event('input'));
    component.mention.onInput(input);

    const resultButton = fixture.nativeElement.querySelector(
      '.search_result_button',
    ) as HTMLButtonElement;
    resultButton.focus();
    resultButton.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    }));
    await fixture.whenStable();

    expect(openSelection).toHaveBeenCalledWith({
      type: 'channel',
      id: 'channel-1',
      messageId: 'message-2',
      threadId: undefined,
    });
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
    input.value = '@blue';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'e' }));
    component.mention.trigger.set({ trigger: '@', query: 'blue', start: 0 });
    component.onSelectProfile(profile);
    fixture.detectChanges();
    await fixture.whenStable();

    input.value = '@Bernd Friedrich meine nachricht';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'e' }));
    fixture.detectChanges();
    expect(component.mention.text).toBe('@Bernd Friedrich meine nachricht');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    component.onSearchKeydown(new KeyboardEvent('keydown', { key: 'Enter' }), fixture.nativeElement.querySelector('[role="search"]'));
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
    profilesSignal.set([{ ...profile, name: 'BLUE' }]);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '@BLUE';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'E' }));
    component.mention.trigger.set({ trigger: '@', query: 'BLUE', start: 0 });
    component.onSelectProfile({ ...profile, name: 'BLUE' });
    fixture.detectChanges();
    await fixture.whenStable();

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

  it('keeps a selected # channel in the input so it can be deleted', async () => {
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

    expect(openSelection).not.toHaveBeenCalled();
    expect(sendMessage).not.toHaveBeenCalled();
    expect(input.value).toBe('#entwicklung ');

    input.value = '#';
    input.dispatchEvent(new Event('input'));
    component.mention.onInput(input);
    expect(component.mention.text).toBe('#');
  });

  it('sends a selected # channel with a message and clears the search input', async () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    const sendMessage = vi.fn();
    component.sendSearchMessage.subscribe(sendMessage);
    channelsSignal.set([{ id: 'channel-1', name: 'entwicklung' }]);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Nachrichten suchen"]',
    ) as HTMLInputElement;
    input.value = '#ent';
    input.dispatchEvent(new Event('input'));
    component.mention.trigger.set({ trigger: '#', query: 'entwicklung', start: 0 });
    component.onSelectChannel({ id: 'channel-1', name: 'entwicklung' });
    fixture.detectChanges();
    await fixture.whenStable();

    input.value = '#entwicklung Update';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'e' }));
    fixture.detectChanges();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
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
