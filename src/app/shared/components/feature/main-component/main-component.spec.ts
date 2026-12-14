import { PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { MainComponent } from './main-component';
import { Database } from '../../../services/db';

describe('MainComponent loading animations', () => {
  function createMockDatabase(overrides: Record<string, unknown> = {}) {
    return {
      profiles: signal([]),
      profilesLoading: signal(false),
      channels: signal([]),
      channelsLoading: signal(false),
      channel: signal(null),
      channelLoading: signal(false),
      chatMsg: signal([]),
      channelMsg: signal([]),
      threadMsg: signal([]),
      isLogin: signal(false),
      getCurrentUserId: () => 'user-1',
      getChannels: vi.fn().mockResolvedValue(undefined),
      getCachedChatId: vi.fn().mockReturnValue(null),
      getChatId: vi.fn().mockResolvedValue('chat-1'),
      loadMsg: vi.fn().mockResolvedValue(undefined),
      getChannelContent: vi.fn().mockResolvedValue(undefined),
      getThreadId: vi.fn().mockResolvedValue('thread-1'),
      clearChatMessages: vi.fn(),
      clearChannelMessages: vi.fn(),
      clearChannelContent: vi.fn(),
      clearThreadMessages: vi.fn(),
      newMsg: vi.fn().mockResolvedValue(undefined),
      ...overrides,
    };
  }

  it('shows sidebar shimmer skeletons only after channels and profiles remain loading for 1.5 seconds', () => {
    const mockDb = createMockDatabase({
      channelsLoading: signal(true),
      profilesLoading: signal(true),
    });

    TestBed.configureTestingModule({
      imports: [MainComponent],
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: Database, useValue: mockDb },
      ],
    });

    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(MainComponent);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[aria-label="Channels werden geladen"]')).toBeNull();
      expect(fixture.nativeElement.querySelector('[aria-label="Direktnachrichten werden geladen"]')).toBeNull();

      vi.advanceTimersByTime(1500);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[aria-label="Channels werden geladen"]')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('[aria-label="Direktnachrichten werden geladen"]')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows message skeletons only after loading lasts 1.5 seconds and reveals loaded messages', async () => {
    let resolveLoadMsg!: () => void;
    const loadMsgPromise = new Promise<void>((resolve) => {
      resolveLoadMsg = resolve;
    });

    const channelMsg = signal<any[]>([]);
    const mockDb = createMockDatabase({
      channelMsg,
      loadMsg: vi.fn().mockReturnValue(loadMsgPromise),
    });

    TestBed.configureTestingModule({
      imports: [MainComponent],
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: Database, useValue: mockDb },
      ],
    });

    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(MainComponent);
      const component = fixture.componentInstance;
      fixture.detectChanges();

      const openPromise = component.open_Chat('channel-1', undefined, undefined, false);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('app-message-skeleton')).toBeNull();
      expect(fixture.nativeElement.querySelector('app-chat-placeholder')).toBeNull();

      vi.advanceTimersByTime(1500);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('app-message-skeleton')).toBeTruthy();

      channelMsg.set([
        {
          id: 'msg-1',
          content: 'Geladener Nachrichtentext',
          created_at: '2026-12-13T12:00:00Z',
          edited_at: null,
          sender_id: 'user-1',
          reactions: [],
        },
      ]);
      resolveLoadMsg();
      await openPromise;
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('app-message-skeleton')).toBeNull();
      expect(fixture.nativeElement.textContent).toContain('Geladener Nachrichtentext');
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not resend server requests when clicking the already open channel again', async () => {
    const mockDb = createMockDatabase();

    TestBed.configureTestingModule({
      imports: [MainComponent],
      providers: [
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: Database, useValue: mockDb },
      ],
    });

    const fixture = TestBed.createComponent(MainComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    await component.open_Chat('channel-1', undefined, undefined, false);
    await component.open_Chat('channel-1', undefined, undefined, false);

    expect(mockDb.loadMsg).toHaveBeenCalledTimes(1);
    expect(mockDb.getChannelContent).toHaveBeenCalledTimes(1);

    await component.open_Chat('channel-2', undefined, undefined, false);
    await component.open_Chat('channel-1', undefined, undefined, false);

    expect(mockDb.loadMsg).toHaveBeenCalledTimes(3);
    expect(mockDb.getChannelContent).toHaveBeenCalledTimes(3);
  });

  it('does not resend server requests when opening the same direct chat multiple times', async () => {
    let resolveChatId!: (id: string) => void;
    const chatIdPromise = new Promise<string>((resolve) => {
      resolveChatId = resolve;
    });
    const mockDb = createMockDatabase({
      getChatId: vi.fn().mockReturnValue(chatIdPromise),
    });

    TestBed.configureTestingModule({
      imports: [MainComponent],
      providers: [
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: Database, useValue: mockDb },
      ],
    });

    const fixture = TestBed.createComponent(MainComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const firstOpen = component.open_Dm('user-2', false);
    const secondOpen = component.open_Dm('user-2', false);

    resolveChatId('chat-2');
    await Promise.all([firstOpen, secondOpen]);
    await component.open_Dm('user-2', false);

    expect(mockDb.getChatId).toHaveBeenCalledTimes(1);
    expect(mockDb.loadMsg).toHaveBeenCalledTimes(1);
  });

  it('uses the cached direct chat ID before looking up the chat on the server', async () => {
    const mockDb = createMockDatabase({
      getCachedChatId: vi.fn().mockReturnValue('chat-cached'),
    });

    TestBed.configureTestingModule({
      imports: [MainComponent],
      providers: [
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: Database, useValue: mockDb },
      ],
    });

    const fixture = TestBed.createComponent(MainComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    await component.open_Dm('user-2', false);

    expect(mockDb.getChatId).not.toHaveBeenCalled();
    expect(mockDb.loadMsg).toHaveBeenCalledWith('chat', 'chat-cached');
  });

  it('shows cached messages while the server refresh is still pending', async () => {
    let resolveLoad!: () => void;
    const loadPromise = new Promise<void>((resolve) => {
      resolveLoad = resolve;
    });
    const chatMsg = signal<any[]>([]);
    const cachedMessage = {
      id: 'cached-message',
      content: 'Cached chat message',
      created_at: '2026-12-13T12:00:00Z',
      edited_at: null,
      sender_id: 'user-2',
      reactions: [],
    };
    const mockDb = createMockDatabase({
      chatMsg,
      getCachedChatId: vi.fn().mockReturnValue('chat-cached'),
      loadMsg: vi.fn().mockImplementation(() => {
        chatMsg.set([cachedMessage]);
        return loadPromise;
      }),
    });

    TestBed.configureTestingModule({
      imports: [MainComponent],
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: Database, useValue: mockDb },
      ],
    });

    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(MainComponent);
      fixture.detectChanges();
      const openPromise = fixture.componentInstance.open_Dm('user-2', false);
      fixture.detectChanges();

      vi.advanceTimersByTime(1500);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('app-message-skeleton')).toBeNull();
      expect(fixture.nativeElement.textContent).toContain('Cached chat message');

      resolveLoad();
      await openPromise;
    } finally {
      vi.useRealTimers();
    }
  });
});
