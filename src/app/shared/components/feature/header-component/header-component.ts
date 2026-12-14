import { afterNextRender, Component, computed, inject, Injector, signal, WritableSignal, Output, EventEmitter, Input, ElementRef, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { Database } from '../../../services/db';
import { FormsModule, NgModel } from '@angular/forms';
import { ActiveService } from '../../../services/set_aktiv_service';
import { Profile } from '../../../interfaces/profile';
import { SignalChannel, ChannelIdAndName } from '../../../interfaces/db/db-channels';
import { MentionService, MentionController } from '../../../services/mention';
import { SelectionSuggestions } from '../../ui/selection-suggestions/selection-suggestions';
import { SearchSuggestions } from '../../ui/search-suggestions/search-suggestions';
import { SearchMessages, SearchResultView } from '../../../interfaces/messages'
import { Avatar } from '../../ui/avatar/avatar';
import { Spinner } from '../../ui/spinner/spinner';
import { delayedLoading } from '../../../services/delayed-loading';

@Component({
  selector: 'app-header-component',
  imports: [FormsModule, SelectionSuggestions, SearchSuggestions, Avatar, Spinner],
  templateUrl: './header-component.html',
  styleUrl: './header-component.css',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:focusin)': 'onDocumentFocus($event)',
  },
})
export class HeaderComponent {
  private readonly router: Router = inject(Router);
  private readonly location: Location = inject(Location);
  private readonly injector: Injector = inject(Injector);
  private readonly searchWrapper = viewChild<ElementRef<HTMLElement>>('searchWrapper');
  private readonly searchWrapperMobile = viewChild<ElementRef<HTMLElement>>('searchWrapperMobile');

  ngOnInit() {
    const state: unknown = this.location.getState();
    if (state && typeof state === 'object' && 'event' in state && state.event === 'change_avatar') {
      this.openProfile();
    }
  }

  dialog_open = false;

  @Output() openUserProfile = new EventEmitter<void>();

  searchResults: WritableSignal<SearchResultView[]> = signal([]);
  searchLoading: WritableSignal<boolean> = signal(false);
  loadingLogout: WritableSignal<boolean> = signal(false);
  showLoadingLogout = delayedLoading(this.loadingLogout);
  private searchRequestId = 0;
  private searchPending = false;
  private pendingTabToResults = false;

  db = inject(Database);
  active = inject(ActiveService);

  profilesLoading = computed(() => this.db.profilesLoading?.() ?? false);
  showProfilesLoading = delayedLoading(this.profilesLoading);
  currentUser = computed(
    () => this.db.profiles().find((p) => p.id === this.db.getCurrentUserId()) ?? null,
  );

  toggle_Dialog() {
    this.dialog_open = !this.dialog_open;
  }

  openProfile() {
    this.openUserProfile.emit();
    this.dialog_open = false;
  }

  async logout(): Promise<void> {
    if (this.loadingLogout()) return;
    this.loadingLogout.set(true);
    try {
      await this.db.logout();
      this.dialog_open = false;
      this.router.navigate(['/']);
    } finally {
      this.loadingLogout.set(false);
    }
  }

  @Input() type: 'channel' | 'chat' | 'search' | null = null;
  @Input() dmPartner: Profile | null = null;
  @Input() isSelfChat: boolean = false;
  @Input() channelInfo: SignalChannel = null;
  @Input() memberProfiles: Profile[] = [];

  @Output() openChannelInfo = new EventEmitter<void>();
  @Output() openAddMember = new EventEmitter<void>();
  @Output() openMembers = new EventEmitter<void>();
  @Output() openSelection = new EventEmitter<{
    type: 'chat' | 'channel';
    id: string;
    messageId?: string;
    threadId?: string;
  }>();
  @Output() openChatById = new EventEmitter<{ chatId: string; messageId: string; threadId?: string }>();
  @Output() sendSearchMessage = new EventEmitter<{
    type: 'chat' | 'channel';
    id: string;
    content: string;
  }>();

  mention: MentionController = inject(MentionService).createController(true);
  private activeSearchInput: HTMLInputElement | null = null

  async onSearchFieldClick(input: HTMLInputElement) {
    const requestId = ++this.searchRequestId;
    this.activeSearchInput = input
    this.mention.onInput(input);
    const searchText = input.value
    if (this.mention.trigger() === null && searchText.trim().length > 0) {
      this.searchPending = true;
      this.searchLoading.set(true);
      try {
        const result = await this.db.searchMsg(searchText);
        if (requestId !== this.searchRequestId) return;
        this.searchPending = false;
        this.searchLoading.set(false);
        this.searchResults.set(result ? this.search_content(result) : []);
        if (this.pendingTabToResults) {
          this.pendingTabToResults = false;
          afterNextRender(() => this.focusSearchResult(input), { injector: this.injector });
        }
      } catch {
        if (requestId === this.searchRequestId) {
          this.searchPending = false;
          this.searchLoading.set(false);
        }
      }
    } else {
      this.searchPending = false;
      this.searchLoading.set(false);
      this.pendingTabToResults = false;
      this.searchResults.set([]);
    }
  }

  onSearchKeydown(event: KeyboardEvent, searchWrapper: HTMLElement) {
    if (event.target instanceof HTMLButtonElement) return

    if (event.key === 'Enter' && this.mention.trigger()) {
      event.preventDefault()
      const trigger = this.mention.trigger()
      if (trigger?.trigger === '@') {
        const profile = this.mention.profileSuggestions(true)[0]
        if (profile) this.onSelectProfile(profile)
        else this.sendDirectTargetMessage()
      } else if (trigger?.trigger === '#') {
        const channel = this.mention.channelSuggestions()[0]
        if (channel) this.onSelectChannel(channel)
        else this.sendDirectTargetMessage()
      }
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      this.sendDirectTargetMessage()
      return
    }
    if (event.key !== 'Tab' || event.shiftKey || !this.searchPending || this.searchResults().length > 0) return;

    const target = event.target;
    const input = searchWrapper.querySelector('input');
    const searchButton = searchWrapper.querySelector('button[aria-label="Suche ausführen"]');
    if (target !== input && target !== searchButton) return;

    event.preventDefault();
    this.pendingTabToResults = true;
  }

  private focusSearchResult(input: HTMLInputElement) {
    const wrapper = input.closest<HTMLElement>('[role="search"]');
    const firstResult = wrapper?.querySelector<HTMLButtonElement>('.search_result_button');
    if (firstResult) {
      firstResult.focus();
      return;
    }
    wrapper?.querySelector<HTMLButtonElement>('[aria-label="Suche ausführen"]')?.focus();
  }

  onSelectProfile(profile: Profile) {
    this.mention.selectProfile(profile);
    this.focusSearchInput()
  }

  onSelectChannel(channel: ChannelIdAndName) {
    this.mention.selectChannel(channel);
    this.focusSearchInput()
  }

  navigateProfile(profile: Profile): void {
    this.clearSearchDropdown(true)
    this.clearSearchInput()
    this.openSelection.emit({ type: 'chat', id: profile.id })
  }

  navigateChannel(channel: ChannelIdAndName): void {
    this.clearSearchDropdown(true)
    this.clearSearchInput()
    this.openSelection.emit({ type: 'channel', id: channel.id })
  }

  private sendDirectTargetMessage(): void {
    const text = this.mention.text.trim()
    if (!text) return

    const directTarget = this.getDirectTarget()
    if (directTarget) {
      this.sendSearchMessage.emit(directTarget)
      this.finishDirectSend()
    }
  }

  private getDirectTarget(): { type: 'chat' | 'channel'; id: string; content: string } | null {
    const text = this.mention.text.trim()
    if (!text) return null

    const profile = this.db.profiles()
      .filter(candidate => text.toLocaleLowerCase().startsWith(`@${candidate.name.toLocaleLowerCase()}`))
      .sort((first, second) => second.name.length - first.name.length)
      .find(candidate => {
        const remainder = text.slice(candidate.name.length + 1)
        return remainder.length > 0 && /^\s/.test(remainder)
      })
    if (profile) {
      const content = text.slice(profile.name.length + 1).trim()
      if (content) return { type: 'chat', id: profile.id, content }
      return null
    }

    const channel = this.db.channels()
      .filter(candidate => text.toLocaleLowerCase().startsWith(`#${candidate.name.toLocaleLowerCase()}`))
      .sort((first, second) => second.name.length - first.name.length)
      .find(candidate => {
        const remainder = text.slice(candidate.name.length + 1)
        return remainder.length > 0 && /^\s/.test(remainder)
      })
    if (channel) {
      const content = text.slice(channel.name.length + 1).trim()
      if (content) return { type: 'channel', id: channel.id, content }
    }
    return null
  }

  private finishDirectSend(): void {
    this.resetCompose()
    this.clearSearchInput()
  }

  private resetCompose(): void {
    this.mention.text = ''
    this.mention.trigger.set(null)
    this.searchResults.set([])
  }

  private clearSearchInput(): void {
    afterNextRender(() => {
      const input = this.activeSearchInput
      if (!input) return
      input.value = this.mention.text
    }, { injector: this.injector })
  }

  private focusSearchInput(): void {
    afterNextRender(() => {
      const input = this.activeSearchInput
      if (!input) return
      input.value = this.mention.text
      input.focus()
      input.setSelectionRange(input.value.length, input.value.length)
    }, { injector: this.injector })
  }

  onDocumentFocus(event: FocusEvent) {
    if (this.isWithinSearchWrapper(event.target)) return;
    this.clearSearchDropdown(false);
  }

  onDocumentClick(event: MouseEvent) {
    if (this.isWithinSearchWrapper(event.target)) return;
    this.clearSearchDropdown(false);
  }

  private isWithinSearchWrapper(target: EventTarget | null): boolean {
    if (!(target instanceof Node)) return false;
    return this.searchWrapper()?.nativeElement.contains(target) === true
      || this.searchWrapperMobile()?.nativeElement.contains(target) === true;
  }

  private clearSearchDropdown(clearComposeTarget = true) {
    this.searchRequestId++;
    this.searchPending = false;
    this.searchLoading.set(false);
    this.pendingTabToResults = false;
    this.mention.trigger.set(null);
    this.searchResults.set([]);
    if (clearComposeTarget) this.resetCompose()
  }

  onSelectSearchResult(result: SearchResultView) {
    this.clearSearchDropdown(true);
    if (result.type === 'channel') {
      this.openSelection.emit({ type: 'channel', id: result.targetId, messageId: result.id, threadId: result.threadId ?? undefined });
    } else {
      this.openChatById.emit({ chatId: result.targetId, messageId: result.id, threadId: result.threadId ?? undefined });
    }
  }

  search_content(results: SearchMessages): SearchResultView[] {
    const views: SearchResultView[] = [];

    for (const message of results) {
      const date = new Date(message.created_at).toLocaleDateString('de-DE');

      if (message.channel_id) {
        const channel = this.db.channels().find((channel) => channel.id === message.channel_id);
        if (channel === undefined) continue;
        this.push_to_channel(views, message, date, channel);
      } else if (message.chat_id) this.push_to_chat(views, message, date);
    }
    return views;
  }

  push_to_channel(
    views: SearchResultView[],
    message: SearchMessages[number],
    date: string,
    channel: ChannelIdAndName,
  ) {
    const senderName = this.db.profiles().find((profile: Profile) => profile.id === message.sender_id)?.name;
    views.push({
      id: message.id,
      content: message.content,
      label: `# ${channel.name}`,
      senderName,
      date,
      type: 'channel',
      targetId: channel.id,
      threadId: message.thread_id,
    });
  }

  push_to_chat(views: SearchResultView[], message: SearchMessages[number], date: string) {
    const senderName = this.db.profiles().find((profile: Profile) => profile.id === message.sender_id)?.name;
    views.push({
      id: message.id,
      content: message.content,
      label: 'Direktnachricht',
      senderName,
      date,
      type: 'chat',
      targetId: message.chat_id!,
      threadId: message.thread_id,
    });
  }
}
