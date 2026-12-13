import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Message, Messages } from '../interfaces/messages';
import { MsgType } from '../interfaces/db/db-messages';

interface CachedMessages {
  version: 1;
  messages: Messages;
}

const CACHE_PREFIX = 'da-bubble:messages:v1:';

export function mergeMessageLists(...lists: Messages[]): Messages {
  const messagesById = new Map<string, Message>();

  for (const list of lists) {
    for (const message of list) {
      const previous = messagesById.get(message.id);
      messagesById.set(
        message.id,
        previous
          ? { ...previous, ...message, reactions: message.reactions ?? previous.reactions ?? [] }
          : { ...message, reactions: message.reactions ?? [] },
      );
    }
  }

  return [...messagesById.values()].sort(
    (first, second) =>
      first.created_at.localeCompare(second.created_at) || first.id.localeCompare(second.id),
  );
}

@Injectable({
  providedIn: 'root',
})
export class MessageCache {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  read(userId: string, type: MsgType, conversationId: string): Messages | null {
    const storage = this.getStorage();
    if (!storage || !userId) return null;

    const key = this.getKey(userId, type, conversationId);
    let serialized: string | null;
    try {
      serialized = storage.getItem(key);
    } catch (error) {
      console.warn('[Message cache] Could not read cached messages.', error);
      return null;
    }
    if (serialized === null) return null;

    try {
      const cached: unknown = JSON.parse(serialized);
      if (!this.isCachedMessages(cached)) throw new Error('Unsupported or invalid cache data.');
      return cached.messages;
    } catch (error) {
      console.warn('[Message cache] Discarding invalid cached messages.', error);
      this.removeKey(storage, key);
      return null;
    }
  }

  write(userId: string, type: MsgType, conversationId: string, messages: Messages): void {
    const storage = this.getStorage();
    if (!storage || !userId) return;

    const cached: CachedMessages = { version: 1, messages };
    try {
      storage.setItem(this.getKey(userId, type, conversationId), JSON.stringify(cached));
    } catch (error) {
      console.warn('[Message cache] Could not save cached messages.', error);
    }
  }

  mergeIfCached(
    userId: string,
    type: MsgType,
    conversationId: string,
    messages: Messages,
  ): void {
    const cached = this.read(userId, type, conversationId);
    if (cached === null) return;
    this.write(userId, type, conversationId, mergeMessageLists(cached, messages));
  }

  removeUser(userId: string): void {
    const storage = this.getStorage();
    if (!storage || !userId) return;

    const userPrefix = `${CACHE_PREFIX}${encodeURIComponent(userId)}:`;
    const keys: string[] = [];
    try {
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index);
        if (key?.startsWith(userPrefix)) keys.push(key);
      }
    } catch (error) {
      console.warn('[Message cache] Could not list cached conversations for sign-out cleanup.', error);
      return;
    }

    for (const key of keys) this.removeKey(storage, key);
  }

  private getStorage(): Storage | null {
    if (!this.isBrowser) return null;
    try {
      return window.localStorage;
    } catch (error) {
      console.warn('[Message cache] Browser storage is unavailable.', error);
      return null;
    }
  }

  private getKey(userId: string, type: MsgType, conversationId: string): string {
    return `${CACHE_PREFIX}${encodeURIComponent(userId)}:${type}:${encodeURIComponent(conversationId)}`;
  }

  private isCachedMessages(value: unknown): value is CachedMessages {
    if (!value || typeof value !== 'object') return false;
    const cached = value as Partial<CachedMessages>;
    return cached.version === 1 &&
      Array.isArray(cached.messages) &&
      cached.messages.every(this.isMessage);
  }

  private isMessage(value: unknown): value is Message {
    if (!value || typeof value !== 'object') return false;
    const message = value as Partial<Message>;
    return typeof message.id === 'string' &&
      typeof message.sender_id === 'string' &&
      typeof message.content === 'string' &&
      typeof message.created_at === 'string' &&
      Array.isArray(message.reactions);
  }

  private removeKey(storage: Storage, key: string): void {
    try {
      storage.removeItem(key);
    } catch (error) {
      console.warn('[Message cache] Could not remove cached messages.', error);
    }
  }
}
