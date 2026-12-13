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

  it('shows shimmer skeletons in the sidebar while channels and profiles are loading', () => {
    const mockDb = createMockDatabase({
      channelsLoading: signal(true),
      profilesLoading: signal(true),
    });

    TestBed.configureTestingModule({
      imports: [MainComponent],
      providers: [
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: Database, useValue: mockDb },
      ],
    });

    const fixture = TestBed.createComponent(MainComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[aria-label="Channels werden geladen"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[aria-label="Direktnachrichten werden geladen"]')).toBeTruthy();
  });

  it('shows symbolic message skeletons while chat messages are loading and reveals messages once loaded', async () => {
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
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: Database, useValue: mockDb },
      ],
    });

    const fixture = TestBed.createComponent(MainComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const openPromise = component.open_Chat('channel-1', undefined, undefined, false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-message-skeleton')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-chat-placeholder')).toBeNull();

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
  });
});
