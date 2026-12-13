import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { Message, Messages } from '../interfaces/messages';
import { MessageCache } from './message-cache';

describe('MessageCache', () => {
  let cache: MessageCache;
  const storage = new Map<string, string>();
  const localStorageMock: Storage = {
    get length() { return storage.size; },
    clear: () => storage.clear(),
    getItem: (key) => storage.get(key) ?? null,
    key: (index) => [...storage.keys()][index] ?? null,
    removeItem: (key) => storage.delete(key),
    setItem: (key, value) => storage.set(key, value),
  };

  const message = (id: string, createdAt: string, content = id): Message => ({
    id,
    sender_id: 'user-1',
    content,
    reactions: [],
    channel_id: null,
    chat_id: 'chat-1',
    thread_id: null,
    created_at: createdAt,
    edited_at: null,
  });

  beforeEach(() => {
    storage.clear();
    Object.defineProperty(window, 'localStorage', { configurable: true, value: localStorageMock });
    TestBed.configureTestingModule({
      providers: [
        MessageCache,
        { provide: PLATFORM_ID, useValue: 'browser' },
      ],
    });
    cache = TestBed.inject(MessageCache);
  });

  afterEach(() => {
    storage.clear();
  });

  it('stores conversations separately for each user', () => {
    const messages: Messages = [message('msg-1', '2026-12-13T12:00:00.000Z')];
    cache.write('user-1', 'chat', 'chat-1', messages);

    expect(cache.read('user-1', 'chat', 'chat-1')).toEqual(messages);
    expect(cache.read('user-2', 'chat', 'chat-1')).toBeNull();
  });

  it('stores direct chat IDs separately for each user', () => {
    cache.writeChatId('user-1', 'user-2', 'chat-1');

    expect(cache.readChatId('user-1', 'user-2')).toBe('chat-1');
    expect(cache.readChatId('user-3', 'user-2')).toBeNull();
  });

  it('finds an existing direct chat from its cached partner messages', () => {
    cache.write('user-1', 'chat', 'chat-1', [
      { ...message('msg-1', '2026-12-13T12:00:00.000Z'), sender_id: 'user-2' },
    ]);

    expect(cache.findChatIdForPartner('user-1', 'user-2')).toBe('chat-1');
  });

  it('merges realtime messages without duplicates and keeps chronological order', () => {
    const original = message('msg-1', '2026-12-13T12:00:00.000Z');
    cache.write('user-1', 'chat', 'chat-1', [original]);
    cache.mergeIfCached('user-1', 'chat', 'chat-1', [
      message('msg-2', '2026-12-13T12:02:00.000Z'),
      message('msg-1', original.created_at, 'Edited message'),
    ]);

    expect(cache.read('user-1', 'chat', 'chat-1')).toEqual([
      message('msg-1', original.created_at, 'Edited message'),
      message('msg-2', '2026-12-13T12:02:00.000Z'),
    ]);
  });

  it('clears only the signed-out user cache', () => {
    cache.write('user-1', 'chat', 'chat-1', [message('msg-1', '2026-12-13T12:00:00.000Z')]);
    cache.write('user-2', 'chat', 'chat-1', [message('msg-2', '2026-12-13T12:00:00.000Z')]);
    cache.writeChatId('user-1', 'user-2', 'chat-1');
    cache.writeChatId('user-2', 'user-1', 'chat-2');

    cache.removeUser('user-1');

    expect(cache.read('user-1', 'chat', 'chat-1')).toBeNull();
    expect(cache.read('user-2', 'chat', 'chat-1')).toHaveLength(1);
    expect(cache.readChatId('user-1', 'user-2')).toBeNull();
    expect(cache.readChatId('user-2', 'user-1')).toBe('chat-2');
  });
});
