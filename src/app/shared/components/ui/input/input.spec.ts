import { PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Input } from './input';
import { Database } from '../../../services/db';
import { MentionService } from '../../../services/mention';
import { DraftCache } from '../../../services/draft-cache';

describe('Input draft cache', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Input],
      providers: [
        MentionService,
        DraftCache,
        { provide: PLATFORM_ID, useValue: 'server' },
        {
          provide: Database,
          useValue: {
            profiles: signal([]),
            channels: signal([]),
          },
        },
      ],
    });
  });

  it('keeps separate drafts for chat, channel, and thread targets', () => {
    const fixture = TestBed.createComponent(Input);
    const component = fixture.componentInstance;

    fixture.componentRef.setInput('cacheKey', 'chat:a');
    fixture.detectChanges();
    component.mention.text = 'hallo';

    fixture.componentRef.setInput('cacheKey', 'channel:b');
    fixture.detectChanges();
    expect(component.mention.text).toBe('');
    component.mention.text = '123';

    fixture.componentRef.setInput('cacheKey', 'thread:c');
    fixture.detectChanges();
    expect(component.mention.text).toBe('');
    component.mention.text = 'thread draft';

    fixture.componentRef.setInput('cacheKey', 'chat:a');
    fixture.detectChanges();
    expect(component.mention.text).toBe('hallo');

    fixture.componentRef.setInput('cacheKey', 'channel:b');
    fixture.detectChanges();
    expect(component.mention.text).toBe('123');

    fixture.componentRef.setInput('cacheKey', 'thread:c');
    fixture.detectChanges();
    expect(component.mention.text).toBe('thread draft');
  });

  it('removes the current draft after sending', () => {
    const fixture = TestBed.createComponent(Input);
    const component = fixture.componentInstance;
    const sent = vi.fn();
    component.sent.subscribe(sent);

    fixture.componentRef.setInput('cacheKey', 'chat:a');
    fixture.detectChanges();
    component.mention.text = 'hallo';
    component.send();

    fixture.componentRef.setInput('cacheKey', 'chat:b');
    fixture.detectChanges();
    fixture.componentRef.setInput('cacheKey', 'chat:a');
    fixture.detectChanges();

    expect(sent).toHaveBeenCalledWith('hallo');
    expect(component.mention.text).toBe('');
  });
});
