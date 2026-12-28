import { Component, inject, signal, WritableSignal, computed, effect, viewChild, ElementRef, PLATFORM_ID, input, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Workspace } from '../../ui/workspace/workspace'
import { Channels } from '../../ui/channels/channels'
import { Chat } from '../../ui/chat/chat'
import { Thread } from '../../ui/thread/thread';
import { Input } from '../../ui/input/input';
import { ChatHeader } from '../../ui/chat-header/chat-header';
import { Database } from '../../../services/db';
import { DateSeparatorService } from '../../../services/date-separator';
import { Profile } from '../../../interfaces/profile';
import { Message } from '../../../interfaces/messages';
import { Dialogs } from '../../ui/dialogs/dialogs';
import { ChatPlaceholder } from '../../ui/chat-placeholder/chat-placeholder';
import { Avatar } from '../../ui/avatar/avatar';
import { MessageSkeleton } from '../../ui/message-skeleton/message-skeleton';
import { delayedLoading } from '../../../services/delayed-loading';

@Component({
  selector: 'app-main-component',
  imports: [Workspace, Channels, Chat, Input, Thread, ChatHeader, Dialogs, ChatPlaceholder, Avatar, MessageSkeleton],
  templateUrl: './main-component.html',
  styleUrl: './main-component.css',
})
export class MainComponent {

    db = inject(Database)
    dateSeparator = inject(DateSeparatorService)
    platformId = inject(PLATFORM_ID)
    
    mobileShowMenu: WritableSignal<boolean> = signal(true)
    active_type: WritableSignal<'channel' | 'chat' | 'search' | null> = signal(null)
    dm_partner: WritableSignal<Profile | null> = signal<Profile | null>(null)
    dialog_mode: WritableSignal<'editChannel' | 'addChannel' | 'addUser_in_addChannel' | 'addMember' | 'members' | 'userProfile' | 'profile' | null> = signal(null)
    dialogAnchor: WritableSignal<DOMRect | null> = signal(null)
    newChannelName = signal('')
    profile_user: WritableSignal<Profile | null> = signal(null)
    thread_root_id: WritableSignal<string | null> = signal(null)
    threadFocusMessageId: WritableSignal<string | null> = signal(null)
    threadScrollToMessageId: string | null = null
    searchResultHighlightId: WritableSignal<string | null> = signal(null)
    private searchResultHighlightTimeout: ReturnType<typeof setTimeout> | null = null
    mainDraftCacheKey = ''
    threadDraftCacheKey = ''
    private mainViewSeq = 0
    private threadViewSeq = 0
    private activeDmUserId = ''
    private activeMainOpenPromise: Promise<void> | null = null

    channelsLoading = computed(() => this.db.channelsLoading?.() ?? false)
    profilesLoading = computed(() => this.db.profilesLoading?.() ?? false)
    showChannelsLoading = delayedLoading(this.channelsLoading)
    showProfilesLoading = delayedLoading(this.profilesLoading)
    showChatHeaderLoading = delayedLoading(() => this.active_type() === 'chat' && !this.dm_partner())
    messagesLoading = signal(false)
    showMessagesLoading = delayedLoading(() => this.messagesLoading() && this.active_content().length === 0)
    channelHeaderLoading = signal(false)
    showChannelHeaderLoading = delayedLoading(this.channelHeaderLoading)
    threadLoading = signal(false)
    showThreadLoading = delayedLoading(() => this.threadLoading() && this.db.threadMsg().length === 0)
    sendingMain = signal(false)
    showSendingMain = delayedLoading(this.sendingMain)
    sendingThread = signal(false)
    showSendingThread = delayedLoading(this.sendingThread)
    savingChannel = signal(false)
    showSavingChannel = delayedLoading(this.savingChannel)
    leavingChannel = signal(false)
    showLeavingChannel = delayedLoading(this.leavingChannel)
    savingProfile = signal(false)
    showSavingProfile = delayedLoading(this.savingProfile)
    
    chatInput = viewChild(Input)
    chatHistory = viewChild<ElementRef<HTMLDivElement>>('chatHistory')
    
channelOpen = true
dmOpen = true
workspace_Open = true
animateWorkspace = false
thread_Open = false
    
thread_id = ''
thread_channel_name = ''
all_user = this.db.profiles
all_channels = this.db.channels
all_channel_members = ""
chat_content = this.db.chatMsg
channel_id = ''
chat_id = ''
channel_info = this.db.channel
channel_content = this.db.channelMsg
scrollToMessageId: string | null = null

thread_root = computed(() => {
    const id = this.thread_root_id()
    if (!id) return null
    return this.active_content().find(m => m.id === id) ?? null
})

constructor(){
    effect(() => {
        if (this.db.isLogin()) this.db.getChannels(this.db.getCurrentUserId())
    })

    effect(() => {
        const first = this.all_channels()[0]
        if (!first || this.active_type() !== null) return
        untracked(() => this.openFirstChannel(first.id))
    })

    effect(() => {
    this.messages_with_sender()
    queueMicrotask(() => {
        const el = this.chatHistory()?.nativeElement
        if (!el) return
        if (this.scrollToMessageId) {
            const target = document.getElementById('msg-' + this.scrollToMessageId)
            if (target) {
                target.scrollIntoView({ block: 'center' })
                target.querySelector<HTMLElement>('.chat_message')?.focus({ preventScroll: true })
                this.scrollToMessageId = null
                return
            }
        }
        el.scrollTop = el.scrollHeight
    })
})

effect(() => {
    this.thread_messages_with_sender()
    this.thread_root()
    const messageId = this.threadFocusMessageId()
    if (!messageId) return
    if (this.threadScrollToMessageId !== messageId) return
    queueMicrotask(() => {
        const target = document.getElementById('thread-msg-' + messageId)
        if (!target) return
        target.scrollIntoView({ block: 'center' })
        target.querySelector<HTMLElement>('.chat_message')?.focus({ preventScroll: true })
        this.threadScrollToMessageId = null
    })
})
}
active_content = computed(() => {
    if (this.active_type() === 'chat') return this.chat_content()
    if (this.active_type() === 'channel') return this.channel_content()
    if (this.active_type() === 'search') return []
    return []
})

is_self_chat = computed(() => this.dm_partner()?.id === this.db.getCurrentUserId())

channel_creator = computed(() =>
    this.all_user().find(user => user.id === this.channel_info()?.created_by) ?? null)

currentUser = computed(() =>
    this.all_user().find(user => user.id === this.db.getCurrentUserId()) ?? null)

channel_member_profiles = computed((): Profile[] => {
    const members = this.channel_info()?.channel_members ?? []
    return members
        .map(member => this.all_user().find(user => user.id === member.user_id))
        .filter((profile): profile is Profile => profile !== undefined)
})

messages_with_sender = computed(() =>
    this.dateSeparator.withSeparators(this.active_content()).map(item => ({
        ...item,
        sender: this.all_user().find(user => user.id === item.message.sender_id)
    }))
);

thread_root_sender = computed(() =>
    this.all_user().find(user => user.id === this.thread_root()?.sender_id))

thread_root_date_label = computed(() => {
    const root = this.thread_root()
    return root ? this.dateSeparator.label(root.created_at) : ''
})

thread_messages_with_sender = computed(() => {
    const replies = this.db.threadMsg().filter(message => message.id !== this.thread_root()?.id)
    return this.dateSeparator.withSeparators(replies).map(item => ({
        ...item,
        sender: this.all_user().find(user => user.id === item.message.sender_id)
    }))
});

openDialogNear(anchor: HTMLElement, mode: 'editChannel' | 'addChannel' | 'addMember' | 'members' | 'userProfile') {
    this.dialogAnchor.set(anchor.getBoundingClientRect())
    this.dialog_mode.set(mode)
}

isNarrowDesktop(): boolean {
    if (!isPlatformBrowser(this.platformId)) return false
    return window.innerWidth >= 1024 && window.innerWidth < 1250
}

toggleMenu(menu: 'dmOpen' | 'channelOpen' | 'workspace' | 'thread') {
    if (menu === 'dmOpen') this.dmOpen = !this.dmOpen;
    if (menu === 'channelOpen') this.channelOpen = !this.channelOpen;
    if (menu === 'workspace') {
        this.animateWorkspace = true
        this.workspace_Open = !this.workspace_Open;
        if (this.workspace_Open && this.isNarrowDesktop()) this.thread_Open = false;
    }
    if (menu === 'thread') this.thread_Open = !this.thread_Open;
}

async open_Dm(id:string, focusComposer = true){
    if (this.active_type() === 'chat' && this.activeDmUserId === id) {
        this.mobileShowMenu.set(false)
        if (this.activeMainOpenPromise) {
            await this.activeMainOpenPromise
        } else if (focusComposer) {
            this.chatInput()?.focus()
        }
        return
    }

    const seq = ++this.mainViewSeq
    const cachedDm = this.db.getCachedChatId(id)
    this.activeDmUserId = id
    this.db.clearChatMessages()
    this.scrollToMessageId = null
    this.thread_Open = false
    this.active_type.set('chat')
    this.dm_partner.set(this.all_user().find(user => user.id === id) ?? null)
    this.mobileShowMenu.set(false)
    this.messagesLoading.set(true)
    this.channelHeaderLoading.set(false)

    const openTask = (async () => {
        try {
            const dm = cachedDm ?? await this.db.getChatId(id)
            if (seq !== this.mainViewSeq) return
            this.chat_id = dm
            this.mainDraftCacheKey = `chat:${dm}`
            await this.db.loadMsg('chat', dm)
            if (seq !== this.mainViewSeq) return
            if (focusComposer) this.chatInput()?.focus()
        } finally {
            if (seq === this.mainViewSeq) {
                this.messagesLoading.set(false)
                this.activeMainOpenPromise = null
            }
        }
    })()

    this.activeMainOpenPromise = openTask
    await openTask
}

backToMenu() {
    this.mobileShowMenu.set(true)
}

onOpenSelection(selection: { type: 'chat' | 'channel'; id: string ; messageId?: string; threadId?: string }) {
    if (selection.messageId) this.highlightSearchResult(selection.messageId)
    if (selection.type === 'chat') this.open_Dm(selection.id)
    else this.open_Chat(selection.id, selection.messageId, selection.threadId)
}

async open_Chat_By_Id(chatId: string, messageId: string, threadId?: string) {
    if (this.active_type() === 'chat' && this.chat_id === chatId && !this.messagesLoading()) {
        this.mobileShowMenu.set(false)
        this.highlightSearchResult(messageId)
        if (threadId) {
            this.thread_Open = true
            this.db.clearThreadMessages()
            this.thread_root_id.set(null)
            this.threadFocusMessageId.set(messageId)
            this.threadScrollToMessageId = messageId
            this.threadLoading.set(true)
            const rootMessageId = await this.db.getThreadRootMessageId(threadId)
            if (rootMessageId) {
                await this.openThread(rootMessageId, messageId, { clearMessages: false, reloadParent: false })
            } else {
                this.threadLoading.set(false)
            }
        } else {
            this.thread_Open = false
            this.scrollToExistingMessage('msg-' + messageId)
        }
        return
    }

    const seq = ++this.mainViewSeq
    this.activeDmUserId = ''
    this.highlightSearchResult(messageId)
    const currentUserId = this.db.getCurrentUserId()

    this.db.clearChatMessages()
    this.active_type.set('chat')
    this.dm_partner.set(null)
    this.scrollToMessageId = threadId ? null : messageId
    this.thread_Open = !!threadId
    this.messagesLoading.set(true)
    this.channelHeaderLoading.set(false)
    if (threadId) {
        this.db.clearThreadMessages()
        this.thread_root_id.set(null)
        this.threadFocusMessageId.set(messageId)
        this.threadScrollToMessageId = messageId
        this.threadLoading.set(true)
    }
    this.chat_id = chatId
    this.mainDraftCacheKey = `chat:${chatId}`
    this.mobileShowMenu.set(false)

    const openTask = (async () => {
        try {
            await this.db.loadMsg('chat', chatId)
            if (seq !== this.mainViewSeq) return

            const partnerId = this.chat_content().find(message => message.sender_id !== currentUserId)?.sender_id ?? currentUserId
            this.activeDmUserId = partnerId
            this.dm_partner.set(this.all_user().find(user => user.id === partnerId) ?? null)
            if (threadId) {
                const rootMessageId = await this.db.getThreadRootMessageId(threadId)
                if (seq !== this.mainViewSeq) return
                if (rootMessageId) {
                    await this.openThread(rootMessageId, messageId, { clearMessages: false, reloadParent: false })
                } else {
                    this.threadLoading.set(false)
                }
            }
        } finally {
            if (seq === this.mainViewSeq) {
                this.messagesLoading.set(false)
                this.activeMainOpenPromise = null
            }
        }
    })()

    this.activeMainOpenPromise = openTask
    await openTask
}

async open_Chat(id: string, messageId?: string, threadId?: string, focusComposer = true) {
    if (this.active_type() === 'channel' && this.channel_id === id) {
        this.mobileShowMenu.set(false)
        if (!messageId && !threadId) {
            if (this.activeMainOpenPromise) {
                await this.activeMainOpenPromise
            } else if (focusComposer) {
                this.chatInput()?.focus()
            }
            return
        }
        if (!this.messagesLoading()) {
            if (threadId) {
                this.thread_Open = true
                this.db.clearThreadMessages()
                this.thread_root_id.set(null)
                this.threadFocusMessageId.set(messageId ?? null)
                this.threadScrollToMessageId = messageId ?? null
                this.threadLoading.set(true)
                const rootMessageId = await this.db.getThreadRootMessageId(threadId)
                if (rootMessageId) {
                    await this.openThread(rootMessageId, messageId, { clearMessages: false, reloadParent: false })
                } else {
                    this.threadLoading.set(false)
                }
            } else if (messageId) {
                this.thread_Open = false
                this.scrollToExistingMessage('msg-' + messageId)
            }
            return
        }
    }

    const seq = ++this.mainViewSeq
    this.activeDmUserId = ''
    this.db.clearChannelMessages()
    this.db.clearChannelContent()
    this.active_type.set('channel')
    this.channel_id = id
    this.mainDraftCacheKey = `channel:${id}`
    this.scrollToMessageId = threadId ? null : messageId ?? null
    this.mobileShowMenu.set(false)
    this.thread_Open = !!threadId
    this.messagesLoading.set(true)
    this.channelHeaderLoading.set(true)
    if (threadId) {
        this.db.clearThreadMessages()
        this.thread_root_id.set(null)
        this.threadFocusMessageId.set(messageId ?? null)
        this.threadScrollToMessageId = messageId ?? null
        this.threadLoading.set(true)
    }

    const openTask = (async () => {
        try {
            await Promise.all([
                this.db.loadMsg('channel', id).finally(() => {
                    if (seq === this.mainViewSeq) this.messagesLoading.set(false)
                }),
                this.db.getChannelContent(id).finally(() => {
                    if (seq === this.mainViewSeq) this.channelHeaderLoading.set(false)
                }),
            ])
            if (seq !== this.mainViewSeq) return
            if (threadId) {
                const rootMessageId = await this.db.getThreadRootMessageId(threadId)
                if (seq !== this.mainViewSeq) return
                if (rootMessageId) {
                    await this.openThread(rootMessageId, messageId, { clearMessages: false, reloadParent: false })
                } else {
                    this.threadLoading.set(false)
                }
            }
            if (!messageId && focusComposer) this.chatInput()?.focus()
        } finally {
            if (seq === this.mainViewSeq) {
                this.messagesLoading.set(false)
                this.channelHeaderLoading.set(false)
                this.activeMainOpenPromise = null
            }
        }
    })()

    this.activeMainOpenPromise = openTask
    await openTask
}

private scrollToExistingMessage(elementId: string): void {
    if (!isPlatformBrowser(this.platformId)) return
    const target = document.getElementById(elementId)
    if (!target) return
    target.scrollIntoView({ block: 'center' })
    target.querySelector<HTMLElement>('.chat_message')?.focus({ preventScroll: true })
}

private highlightSearchResult(messageId: string): void {
    if (this.searchResultHighlightTimeout) clearTimeout(this.searchResultHighlightTimeout)
    this.searchResultHighlightId.set(messageId)
    this.searchResultHighlightTimeout = setTimeout(() => {
        this.searchResultHighlightId.set(null)
        this.searchResultHighlightTimeout = null
    }, 4000)
}

async editChannel(data: { name: string; description: string }) {
    if (this.savingChannel()) return
    this.savingChannel.set(true)
    try {
        await this.db.editChannel(this.channel_id, data.name, data.description)
    } finally {
        this.savingChannel.set(false)
    }
}

async openFirstChannel(id: string) {
    await this.open_Chat(id)
    if (isPlatformBrowser(this.platformId) && window.innerWidth < 1024) this.mobileShowMenu.set(true)
}

async leaveChannel() {
    if (this.leavingChannel()) return
    this.leavingChannel.set(true)
    try {
        await this.db.removeChannelMember(this.channel_id, this.db.getCurrentUserId())
        this.dialog_mode.set(null)
        this.channel_id = ''
        this.active_type.set(null)
        this.mobileShowMenu.set(true)
        await this.db.getChannels(this.db.getCurrentUserId())
    } finally {
        this.leavingChannel.set(false)
    }
}

async openThread(
    messageId: string,
    focusMessageId?: string,
    options: { clearMessages?: boolean; reloadParent?: boolean } = {},
) {
    const seq = ++this.threadViewSeq
    const type = this.active_type()
    const { clearMessages = true, reloadParent = true } = options

    if (clearMessages) this.db.clearThreadMessages()
    this.thread_root_id.set(messageId)
    this.threadFocusMessageId.set(focusMessageId ?? null)
    this.threadScrollToMessageId = focusMessageId ?? null
    this.thread_channel_name = this.channel_info()?.name ?? ''
    this.thread_Open = true
    this.threadLoading.set(true)
    if (this.isNarrowDesktop()) this.workspace_Open = false

    try {
        const cachedThreadId = this.active_content().find(message => message.id === messageId)?.threads?.id
        this.thread_id = cachedThreadId ?? await this.db.getThreadId(messageId)
        if (seq !== this.threadViewSeq) return
        this.threadDraftCacheKey = `thread:${this.thread_id}`
        await this.db.loadMsg('thread', this.thread_id)
        if (seq !== this.threadViewSeq) return

        if (reloadParent && type === 'channel') await this.db.loadMsg('channel', this.channel_id)
        else if (reloadParent && type === 'chat') await this.db.loadMsg('chat', this.chat_id)
    } finally {
        if (seq === this.threadViewSeq) this.threadLoading.set(false)
    }
}

async send_Thread_Content(content: string) {
    if (this.sendingThread()) return
    const senderId = this.db.getCurrentUserId()
    const type = this.active_type()
    const parentId = type === 'chat' ? this.chat_id : this.channel_id
    if (senderId && this.thread_id && (type === 'chat' || type === 'channel')) {
        this.sendingThread.set(true)
        try {
            await this.db.newMsg('thread', parentId, this.thread_id, senderId, content, type)
        } finally {
            this.sendingThread.set(false)
        }
    }
}

openProfileChat(id: string) {
    this.profile_user.set(null)
    this.dialog_mode.set(null)
    this.open_Dm(id)
}

openMentionProfile(profile: Profile) {
    this.profile_user.set(profile)
    this.dialog_mode.set('profile')
}

openUserProfileDialog() {
    this.dialog_mode.set('userProfile')
}

async saveProfileName(name: string) {
    const profile = this.currentUser()
    if (!profile || this.savingProfile()) return
    this.savingProfile.set(true)
    try {
        await this.db.editProfileName(profile.id, name)
        this.dialog_mode.set(null)
    } finally {
        this.savingProfile.set(false)
    }
}

async send_Content(content:string){
    if (this.sendingMain()) return
    const type = this.active_type()
    const senderId = this.db.getCurrentUserId()
    const id = type === 'chat' ? this.chat_id : this.channel_id
    
    if (!type || type === 'search') return

    if (senderId) {
        this.sendingMain.set(true)
        try {
            await this.db.newMsg(type, null, id, senderId, content)
        } finally {
            this.sendingMain.set(false)
        }
    } else {
        console.error('not sending')
    }
}

async sendSearchMessage(target: {
    type: 'chat' | 'channel'
    id: string
    content: string
}): Promise<void> {
    const senderId = this.db.getCurrentUserId()
    if (!senderId || !target.content.trim()) return

    if (target.type === 'chat') {
        await this.open_Dm(target.id, true)
        await this.db.newMsg('chat', null, this.chat_id, senderId, target.content)
    } else {
        await this.open_Chat(target.id, undefined, undefined, true)
        await this.db.newMsg('channel', null, this.channel_id, senderId, target.content)
    }
}
}


