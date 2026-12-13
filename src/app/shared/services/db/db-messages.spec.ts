import { TestBed } from '@angular/core/testing';
import { DatabaseMessages } from './db-messages';
import { Supabase } from './db-superbase';
import { PLATFORM_ID } from '@angular/core';
import { Message, Reaction } from '../../interfaces/messages';
import { MessageCache } from '../message-cache';
import { DatabaseMessageHelper } from './db-message-helper';

describe('DatabaseMessages', () => {
  let service: DatabaseMessages;
  let registeredCallbacks: { table: string; callback: Function }[];
  let mockChannelInstance: any;
  let mockSupabaseClient: any;
  let messagesChain: any;
  let threadsChain: any;
  let reactionsChain: any;
  let defaultChain: any;
  let mockSupabaseService: any;
  let mockMessageCache: any;

  const DEBUG_TEST_FLOW = true; // Set to true to monitor mocked database queries and realtime events

  function createMockChain(tableName: string, resolvedValue: any) {
    let queryActions: any[] = [];

    const logCall = (method: string, args: any[]) => {
      queryActions.push({ method, args });
    };

    const chain: any = {
      select: vi.fn().mockImplementation((...args) => { logCall('select', args); return chain; }),
      update: vi.fn().mockImplementation((...args) => { logCall('update', args); return chain; }),
      insert: vi.fn().mockImplementation((...args) => { logCall('insert', args); return chain; }),
      delete: vi.fn().mockImplementation((...args) => { logCall('delete', args); return chain; }),
      eq: vi.fn().mockImplementation((...args) => { logCall('eq', args); return chain; }),
      in: vi.fn().mockImplementation((...args) => { logCall('in', args); return chain; }),
      ilike: vi.fn().mockImplementation((...args) => { logCall('ilike', args); return chain; }),
      is: vi.fn().mockImplementation((...args) => { logCall('is', args); return chain; }),
      limit: vi.fn().mockImplementation((...args) => { logCall('limit', args); return chain; }),
      gte: vi.fn().mockImplementation((...args) => { logCall('gte', args); return chain; }),
      order: vi.fn().mockImplementation((...args) => { logCall('order', args); return chain; }),
      single: vi.fn().mockImplementation((...args) => { logCall('single', args); return chain; }),
      maybeSingle: vi.fn().mockImplementation((...args) => { logCall('maybeSingle', args); return chain; }),
      then: vi.fn().mockImplementation((onfulfilled: any) => {
        if (DEBUG_TEST_FLOW) {
          console.log(`[Supabase Query][${tableName}] Executed:`, {
            table: tableName,
            query: queryActions,
            resolvesWith: resolvedValue
          });
        }
        queryActions = [];
        return Promise.resolve(resolvedValue).then(onfulfilled);
      }),
    };
    return chain;
  }

  beforeEach(() => {
    registeredCallbacks = [];

    mockChannelInstance = {
      on: vi.fn().mockImplementation((event: string, filter: any, callback: Function) => {
        if (event === 'postgres_changes' && filter && filter.table) {
          registeredCallbacks.push({ table: filter.table, callback });
        }
        return mockChannelInstance;
      }),
      subscribe: vi.fn().mockImplementation(() => mockChannelInstance),
    };

    messagesChain = createMockChain('messages', { data: [], error: null });
    threadsChain = createMockChain('threads', { data: [], error: null });
    reactionsChain = createMockChain('reactions', { data: [], error: null });
    defaultChain = createMockChain('default', { data: null, error: null });

    mockSupabaseClient = {
      channel: vi.fn().mockReturnValue(mockChannelInstance),
      removeChannel: vi.fn(),
      from: vi.fn().mockImplementation((table: string) => {
        if (table === 'messages') return messagesChain;
        if (table === 'threads') return threadsChain;
        if (table === 'reactions') return reactionsChain;
        return defaultChain;
      }),
    };

    mockSupabaseService = {
      supabase: mockSupabaseClient,
    };
    mockMessageCache = {
      read: vi.fn().mockReturnValue(null),
      write: vi.fn(),
      mergeIfCached: vi.fn(),
      removeUser: vi.fn(),
    };
  });

  describe('in Browser environment', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          DatabaseMessages,
          { provide: DatabaseMessageHelper, useValue: {
            checkChat: (chatId: string, message: Message) => chatId === message.chat_id,
            checkCurrentChat: vi.fn().mockResolvedValue(undefined),
            getCurrentUserId: () => 'user_1',
          } },
          { provide: MessageCache, useValue: mockMessageCache },
          { provide: Supabase, useValue: mockSupabaseService },
          { provide: PLATFORM_ID, useValue: 'browser' },
        ],
      });
      service = TestBed.inject(DatabaseMessages);
    });

    it('should be created and subscribe to messages and reactions channels', () => {
      expect(service).toBeTruthy();
      expect(mockSupabaseClient.channel).toHaveBeenCalledWith('realtime:messages');
      expect(mockChannelInstance.on).toHaveBeenCalledTimes(2);
      expect(mockChannelInstance.subscribe).toHaveBeenCalled();
    });

    it('adds the parent context to search results from a thread', async () => {
      messagesChain.then.mockImplementation((onfulfilled: any) =>
        Promise.resolve({
          data: [{
            id: 'reply_1',
            content: 'search match',
            created_at: '2026-06-28T12:00:00Z',
            chat_id: null,
            channel_id: null,
            thread_id: 'thread_1',
          }],
          error: null,
        }).then(onfulfilled),
      );
      threadsChain.then.mockImplementation((onfulfilled: any) =>
        Promise.resolve({
          data: [{ id: 'thread_1', channel_id: null, chat_id: 'chat_1' }],
          error: null,
        }).then(onfulfilled),
      );

      const results = await service.searchMessages('match');

      expect(results[0]).toMatchObject({ chat_id: 'chat_1', thread_id: 'thread_1' });
      expect(messagesChain.select).toHaveBeenCalledWith(expect.stringContaining('sender_id'));
      expect(threadsChain.in).toHaveBeenCalledWith('id', ['thread_1']);
    });

    describe('realtime events', () => {
      const triggerEvent = (table: string, payload: any) => {
        if (DEBUG_TEST_FLOW) {
          console.log(`[Realtime Event][${table}] Triggered event payload:`, payload);
        }
        const matches = registeredCallbacks.filter((c) => c.table === table);
        matches.forEach((m) => m.callback(payload));
      };

      it('should add message on INSERT if message is not present (chat)', () => {
        const newMsg: Message = {
          id: 'msg_1',
          sender_id: 'user_1',
          content: 'Hello Chat',
          reactions: [],
          channel_id: null,
          chat_id: 'chat_1',
          thread_id: null,
          created_at: '2026-06-28T12:00:00Z',
          edited_at: null,
        } as any;

        service.currentChatId = 'chat_1';
        service['currentConversationIds'].chat = 'chat_1';
        triggerEvent('messages', { table: 'messages', eventType: 'INSERT', new: newMsg });
        expect(service._chat_messages()).toContainEqual(newMsg);
      });

      it('should add message on INSERT if message is not present (channel)', () => {
        const newMsg: Message = {
          id: 'msg_1',
          sender_id: 'user_1',
          content: 'Hello Channel',
          reactions: [],
          channel_id: 'chan_1',
          chat_id: null,
          thread_id: null,
          created_at: '2026-06-28T12:00:00Z',
          edited_at: null,
        } as any;

        service['currentConversationIds'].channel = 'chan_1';
        triggerEvent('messages', { table: 'messages', eventType: 'INSERT', new: newMsg });
        expect(service._channel_messages()).toContainEqual(newMsg);
      });

      it('should add message on INSERT if message is not present (thread)', () => {
        const newMsg: Message = {
          id: 'msg_1',
          sender_id: 'user_1',
          content: 'Hello Thread',
          reactions: [],
          channel_id: 'chan_1',
          chat_id: null,
          thread_id: 'thread_1',
          created_at: '2026-06-28T12:00:00Z',
          edited_at: null,
        } as any;

        service['currentConversationIds'].thread = 'thread_1';
        triggerEvent('messages', { table: 'messages', eventType: 'INSERT', new: newMsg });
        expect(service._thread_messages()).toContainEqual(newMsg);
      });

      it('should update message on UPDATE (chat)', () => {
        const oldMsg: Message = {
          id: 'msg_1',
          sender_id: 'user_1',
          content: 'Hello World',
          reactions: [],
          channel_id: null,
          chat_id: 'chat_1',
          thread_id: null,
          created_at: '2026-06-28T12:00:00Z',
          edited_at: null,
        } as any;
        const updatedMsg: Message = { ...oldMsg, content: 'Updated', edited_at: '2026-06-28T12:05:00Z' };

        service._chat_messages.set([oldMsg]);
        service['currentConversationIds'].chat = 'chat_1';
        triggerEvent('messages', { table: 'messages', eventType: 'UPDATE', new: updatedMsg });
        expect(service._chat_messages()).toContainEqual(updatedMsg);
      });

      it('should update message on UPDATE (thread)', () => {
        const oldMsg: Message = {
          id: 'msg_1',
          sender_id: 'user_1',
          content: 'Hello World',
          reactions: [],
          channel_id: 'chan_1',
          chat_id: null,
          thread_id: 'thread_1',
          created_at: '2026-06-28T12:00:00Z',
          edited_at: null,
        } as any;
        const updatedMsg: Message = { ...oldMsg, content: 'Updated Thread', edited_at: '2026-06-28T12:05:00Z' };

        service._thread_messages.set([oldMsg]);
        service['currentConversationIds'].thread = 'thread_1';
        triggerEvent('messages', { table: 'messages', eventType: 'UPDATE', new: updatedMsg });
        expect(service._thread_messages()).toContainEqual(updatedMsg);
      });

      it('should add reaction on INSERT reaction event (thread)', () => {
        const msg: Message = {
          id: 'msg_1',
          sender_id: 'user_1',
          content: 'Hello Thread',
          reactions: [],
          channel_id: 'chan_1',
          chat_id: null,
          thread_id: 'thread_1',
          created_at: '2026-06-28T12:00:00Z',
          edited_at: null,
        } as any;
        const reaction: Reaction = {
          message_id: 'msg_1',
          user_id: 'user_2',
          emoji: '👍',
          created_at: '2026-06-28T12:10:00Z',
        } as any;

        service._thread_messages.set([msg]);
        triggerEvent('reactions', { table: 'reactions', eventType: 'INSERT', new: reaction });
        expect(service._thread_messages()[0].reactions).toContainEqual(reaction);
      });

      it('should remove reaction on DELETE reaction event', () => {
        const reaction1: Reaction = {
          message_id: 'msg_1',
          user_id: 'user_2',
          emoji: '👍',
          created_at: '2026-06-28T12:10:00Z',
        } as any;
        const msg: Message = {
          id: 'msg_1',
          sender_id: 'user_1',
          content: 'Hello World',
          reactions: [reaction1],
          channel_id: null,
          chat_id: 'chat_1',
          thread_id: null,
          created_at: '2026-06-28T12:00:00Z',
          edited_at: null,
        } as any;

        service._chat_messages.set([msg]);
        triggerEvent('reactions', { table: 'reactions', eventType: 'DELETE', old: reaction1 });
        expect(service._chat_messages()[0].reactions).not.toContainEqual(reaction1);
      });
    });

    describe('database query operations', () => {
      it('should fetch messages and update the thread signal', async () => {
        const mockMessages: Message[] = [{ id: 'msg_1', content: 'Thread Hello' } as any];

        messagesChain.then.mockImplementation((onfulfilled: any) =>
          Promise.resolve({ data: mockMessages, error: null }).then(onfulfilled),
        );

        await service.getMessages('thread' as any, 'thread_1');

        expect(messagesChain.eq).toHaveBeenCalledWith('thread_id', 'thread_1');
        expect(service._thread_messages()).toEqual([{ ...mockMessages[0], reactions: [] }]);
      });

      it('loads cached messages and fetches only messages at or after the latest cached timestamp', async () => {
        const cachedMessage: Message = {
          id: 'msg_cached',
          sender_id: 'user_1',
          content: 'Cached message',
          reactions: [],
          channel_id: null,
          chat_id: 'chat_1',
          thread_id: null,
          created_at: '2026-06-28T12:00:00.000Z',
          edited_at: null,
        };
        const newMessage: Message = {
          ...cachedMessage,
          id: 'msg_new',
          content: 'New message',
          created_at: '2026-06-28T12:01:00.000Z',
        };
        mockMessageCache.read.mockReturnValueOnce([cachedMessage]);
        messagesChain.order.mockImplementation(() => {
          expect(service._chat_messages()).toEqual([cachedMessage]);
          return messagesChain;
        });
        messagesChain.then.mockImplementation((onfulfilled: any) =>
          Promise.resolve({ data: [cachedMessage, newMessage], error: null }).then(onfulfilled),
        );

        const loadPromise = service.getMessages('chat', 'chat_1');
        expect(service._chat_messages()).toEqual([cachedMessage]);
        expect(messagesChain.order).not.toHaveBeenCalled();
        await loadPromise;

        expect(messagesChain.gte).toHaveBeenCalledWith('created_at', cachedMessage.created_at);
        expect(service._chat_messages()).toEqual([cachedMessage, newMessage]);
        expect(mockMessageCache.write).toHaveBeenCalledWith(
          'user_1',
          'chat',
          'chat_1',
          [cachedMessage, newMessage],
        );
      });

      it('should create a new message for thread', async () => {
        messagesChain.then.mockImplementation((onfulfilled: any) =>
          Promise.resolve({ data: { id: 'msg_4', content: 'New Thread Message' }, error: null }).then(onfulfilled),
        );

        await service.createNewMessage('thread' as any, 'chan_1', 'thread_1', 'user_1', 'New Thread Message');

        expect(messagesChain.insert).toHaveBeenCalledWith({
          thread_id: 'thread_1',
          channel_id: 'chan_1',
          sender_id: 'user_1',
          content: 'New Thread Message',
          thread_only: true,
        });
      });

      it('should create a new message for a direct-message thread', async () => {
        messagesChain.then.mockImplementation((onfulfilled: any) =>
          Promise.resolve({ data: { id: 'msg_6' }, error: null }).then(onfulfilled),
        );

        await service.createNewMessage(
          'thread',
          'chat_1',
          'thread_1',
          'user_1',
          'New Direct Message Thread Reply',
          'chat',
        );

        expect(messagesChain.insert).toHaveBeenCalledWith({
          thread_id: 'thread_1',
          chat_id: 'chat_1',
          sender_id: 'user_1',
          content: 'New Direct Message Thread Reply',
          thread_only: true,
        });
      });

      it('should exclude direct-message thread replies from the chat history', async () => {
        messagesChain.then.mockImplementation((onfulfilled: any) =>
          Promise.resolve({ data: [], error: null }).then(onfulfilled),
        );

        await service.getMessages('chat', 'chat_1');

        expect(messagesChain.is).toHaveBeenCalledWith('thread_only', null);
      });

      it('should create a new message for chat', async () => {
        messagesChain.then.mockImplementation((onfulfilled: any) =>
          Promise.resolve({ data: { id: 'msg_5' }, error: null }).then(onfulfilled),
        );

        await service.createNewMessage('chat' as any, null, 'chat_1', 'user_1', 'New Chat Message');

        expect(messagesChain.insert).toHaveBeenCalledWith({
          chat_id: 'chat_1',
          sender_id: 'user_1',
          content: 'New Chat Message',
        });
      });
    });
  });
});
