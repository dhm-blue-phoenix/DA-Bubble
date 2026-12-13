import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Profile } from '../../../interfaces/profile';
import { MentionService } from '../../../services/mention';
import { ChatHeader } from './chat-header';

describe('ChatHeader', () => {
  let fixture: ComponentFixture<ChatHeader>;

  const partner: Profile = {
    id: 'user-2',
    email: 'alex@example.com',
    name: 'Alex',
    created_at: '2026-12-13T00:00:00.000Z',
    status: 'online',
    avatar: 'assets/avatar.png',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatHeader],
      providers: [
        { provide: MentionService, useValue: { createController: () => ({}) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ChatHeader);
    fixture.componentRef.setInput('type', 'chat');
    fixture.componentRef.setInput('dmPartner', partner);
  });

  it('opens the direct chat partner profile from the header', () => {
    const openProfile = vi.fn();
    fixture.componentInstance.openProfile.subscribe(openProfile);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('app-avatar img').click();

    expect(openProfile).toHaveBeenCalledWith(partner);
  });
});
