<script lang="ts">
	import ConversationPeople from '#lib/components/ConversationPeople.svelte';
	import ReportDialog from '#lib/components/ReportDialog.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { listingPanel } from '#lib/messages/listingPanel.svelte.ts';
	import MessageMenu from '#lib/components/MessageMenu.svelte';
	import StickerArt from '#lib/components/StickerArt.svelte';
	import StickerTray from '#lib/components/StickerTray.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount, tick, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { cubicOut } from 'svelte/easing';
	import { fly, scale, slide } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import {
		deleteMessage,
		getConversation,
		listMessages,
		markRead,
		parseMessage,
		parseReactions,
		prepareChatPhoto,
		sendMessage,
		toggleReaction,
		uploadChatPhoto,
		type Conversation,
		type OutgoingMessage
	} from '#lib/api/messages.ts';
	import { isRecord, readArray, readBoolean, readString } from '#lib/api/json.ts';
	import { sendRealtime, subscribeRealtime, realtime } from '#lib/api/realtime.svelte.ts';
	import { Avatar, Button, Skeleton } from '#lib/brand/index.ts';
	import {
		burst,
		clearAway,
		collapse,
		flash,
		flyFromComposer,
		glideUp,
		popIn,
		reducedMotion,
		resizeFrom,
		snapshotComposer,
		type ComposerSnapshot
	} from '#lib/messages/motion.ts';
	import { snapAway } from '#lib/messages/snap.ts';
	import { shownText } from '#lib/messages/privateDetails.ts';
	import { previewText, stickerNamed } from '#lib/messages/stickers.ts';
	import { armSandSound, playSandSound } from '#lib/ui/sandSound.ts';
	import {
		MAX_SEND_ATTEMPTS,
		groupReactions,
		isMissingConversation,
		isRefusedContent,
		isRetryable,
		mergeMessages,
		reconcileLatest,
		replyTimeLabel,
		retryDelay,
		toggledLocally,
		withReactions,
		withStatus,
		withRemovalNote,
		withoutMessage,
		type ThreadMessage
	} from '#lib/messages/thread.ts';
	import { TypingPinger, TypingWatch, type TypingSignal } from '#lib/messages/typing.ts';
	import { refreshMessages } from '#lib/notifications/notificationState.svelte.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';
	import { clockTime, dayLabel, sameDay } from '../../routes/messages/messageTime.ts';
	import { dayRemains, runEndIds } from '../../routes/messages/messageRuns.ts';

	type Phase = 'loading' | 'ready' | 'error';
	type Arrival = { kind: 'sent'; from: ComposerSnapshot } | { kind: 'received' };

	interface MenuTarget {
		readonly id: string;
		readonly anchor: DOMRect;
	}

	const MAX_BODY = 4000;
	const NEAR_BOTTOM_PX = 120;
	const LONG_PRESS_MS = 450;
	const LONG_PRESS_SLOP_PX = 8;
	const REPLY_PREVIEW_CHARS = 120;
	const DRAFT_KEY = 'bg:message-draft:';
	const LOADING_BUBBLES = [
		{ mine: false, width: '58%', height: '56px' },
		{ mine: true, width: '44%', height: '40px' },
		{ mine: false, width: '36%', height: '40px' },
		{ mine: true, width: '62%', height: '76px' },
		{ mine: false, width: '48%', height: '56px' }
	];

	interface Attachment {
		readonly blob: Blob;
		readonly url: string;
	}

	interface Props {
		conversationId: string;
		seed?: Conversation;
		onactivity: () => void;
	}

	let { conversationId, seed, onactivity }: Props = $props();

	let reporting = $state(false);
	let moreOpen = $state(false);
	let moreRoot = $state<HTMLDivElement>();

	let phase = $state<Phase>('loading');
	let conversation = $state<Conversation | null>(untrack(() => seed) ?? null);
	let messages = $state<ThreadMessage[]>([]);
	let hasMore = $state(false);
	let loadingEarlier = $state(false);
	let draft = $state('');
	let failure = $state<unknown>(null);
	let replyingTo = $state<ThreadMessage | null>(null);
	let menu = $state<MenuTarget | null>(null);
	let theyAreTyping = $state(false);
	let theyAreHere = false;
	let scroller = $state<HTMLDivElement>();
	let threadList = $state<HTMLOListElement>();
	let field = $state<HTMLTextAreaElement>();
	let attachment = $state<Attachment | null>(null);
	let preparingPhoto = $state(false);
	let stickersOpen = $state(false);
	let picker = $state<HTMLInputElement>();

	const rows = new Map<string, HTMLElement>();
	const bubbles = new Map<string, HTMLElement>();
	const outbox = new SvelteMap<string, OutgoingMessage>();
	const vanishing = new SvelteMap<string, boolean>();
	const photoUrls: string[] = [];
	const refreshedPhotos: string[] = [];
	const pinger = new TypingPinger();
	const watch = new TypingWatch();
	let typingTimer: ReturnType<typeof setTimeout> | undefined;
	let pressTimer: ReturnType<typeof setTimeout> | undefined;
	let pressStart: { x: number; y: number } | null = null;
	const lifecycle = { ended: false };

	function hasEnded(): boolean {
		return lifecycle.ended;
	}

	const latestBookingId = $derived(messages.findLast((message) => message.bookingId)?.bookingId);
	const canSend = $derived(
		(draft.trim().length > 0 || attachment !== null) && draft.length <= MAX_BODY && !preparingPhoto
	);
	const replyPace = $derived(replyTimeLabel(conversation?.counterpartyReplyMinutes));
	const runEnds = $derived(runEndIds(messages, vanishing));
	const menuMessage = $derived(
		menu ? messages.find((message) => message.id === menu?.id) : undefined
	);

	function register(id: string, into: Map<string, HTMLElement>) {
		return (node: HTMLElement) => {
			into.set(id, node);
			return () => {
				if (into.get(id) === node) into.delete(id);
			};
		};
	}

	function isMine(message: ThreadMessage): boolean {
		return message.senderRole === conversation?.role;
	}

	function authorName(message: { senderRole: string }): string {
		if (message.senderRole === 'system') return 'Better Guests';
		return message.senderRole === conversation?.role
			? 'You'
			: (conversation?.counterpartyName ?? '');
	}

	// On phones the page itself scrolls, like every other page; the inner pane only
	// scrolls while the on-screen keyboard has pinned the screen to the visual viewport.
	function pane(): HTMLElement | undefined {
		if (!scroller) return undefined;
		if (getComputedStyle(scroller).overflowY !== 'visible') return scroller;
		return document.scrollingElement instanceof HTMLElement ? document.scrollingElement : scroller;
	}

	function nearBottom(): boolean {
		const node = pane();
		if (!node) return true;
		return node.scrollHeight - node.scrollTop - node.clientHeight < NEAR_BOTTOM_PX;
	}

	function jumpToBottom() {
		const node = pane();
		if (node) node.scrollTop = node.scrollHeight;
	}

	async function scrollToBottom() {
		await tick();
		jumpToBottom();
	}

	function keepEndInView(node: HTMLElement) {
		let atEnd = true;
		const track = () => {
			atEnd = nearBottom();
		};
		const observer = new ResizeObserver(() => {
			if (atEnd) jumpToBottom();
		});
		node.addEventListener('scroll', track, { passive: true });
		window.addEventListener('scroll', track, { passive: true });
		observer.observe(node);
		return () => {
			observer.disconnect();
			node.removeEventListener('scroll', track);
			window.removeEventListener('scroll', track);
		};
	}

	function keepKeyboardUp(event: MouseEvent) {
		if (document.activeElement === field) event.preventDefault();
	}

	function lastRowTop(): number | undefined {
		const last = threadList?.lastElementChild;
		return last instanceof HTMLElement ? last.getBoundingClientRect().top : undefined;
	}

	async function appendLive(lines: ThreadMessage[], arrival: Arrival) {
		const stick = arrival.kind === 'sent' || nearBottom();
		const anchor = threadList?.lastElementChild;
		const anchorTop = lastRowTop();
		messages = mergeMessages(messages, lines);
		await tick();
		if (!stick) return;
		jumpToBottom();
		const glide =
			anchor instanceof HTMLElement && anchor.isConnected && anchorTop !== undefined
				? anchorTop - anchor.getBoundingClientRect().top
				: 0;
		if (threadList) glideUp(threadList, glide);
		for (const line of lines) {
			const bubble = bubbles.get(line.id);
			if (!bubble) continue;
			if (arrival.kind === 'received') popIn(bubble, isMine(line) ? 'end' : 'start');
			else flyFromComposer(bubble, arrival.from, glide);
		}
	}

	async function acknowledge() {
		try {
			await markRead(conversationId);
			await refreshMessages();
			onactivity();
		} catch {
			return;
		}
	}

	async function load() {
		phase = 'loading';
		try {
			const [summary, latest] = await Promise.all([
				getConversation(conversationId),
				listMessages(conversationId)
			]);
			conversation = summary;
			messages = mergeMessages(
				messages.filter((message) => message.status),
				latest.messages
			);
			hasMore = latest.hasMore;
			phase = 'ready';
			announcePresence(true);
			await scrollToBottom();
			void acknowledge();
		} catch (error) {
			if (isMissingConversation(failureOf(error).status)) {
				if (!hasEnded()) await leaveMissingConversation();
				return;
			}
			failure = error;
			phase = 'error';
		}
	}

	async function leaveMissingConversation() {
		await goto(resolve('/messages'), { replace: true });
	}

	async function catchUp() {
		if (phase !== 'ready') return;
		try {
			const latest = await listMessages(conversationId);
			const stick = nearBottom();
			messages = reconcileLatest(messages, latest.messages, latest.hasMore);
			if (stick) await scrollToBottom();
		} catch {
			return;
		}
	}

	async function loadEarlier() {
		const oldest = messages.find((message) => !message.status);
		if (!oldest || loadingEarlier) return;
		loadingEarlier = true;
		const previousHeight = pane()?.scrollHeight ?? 0;
		try {
			const earlier = await listMessages(conversationId, oldest.createdAt);
			messages = mergeMessages(messages, earlier.messages);
			hasMore = earlier.hasMore;
			await tick();
			const node = pane();
			if (node) node.scrollTop += node.scrollHeight - previousHeight;
		} catch {
			showToast('Earlier messages did not load. Try again.');
		} finally {
			loadingEarlier = false;
		}
	}

	function waitBeforeRetry(attempt: number): Promise<void> {
		return new Promise((done) => {
			if (navigator.onLine) {
				setTimeout(done, retryDelay(attempt));
				return;
			}
			window.addEventListener(
				'online',
				() => {
					done();
				},
				{ once: true }
			);
		});
	}

	async function withUploadedPhoto(outgoing: OutgoingMessage): Promise<OutgoingMessage> {
		if (!outgoing.photo || outgoing.imageKey) return outgoing;
		const imageKey = await uploadChatPhoto(conversationId, outgoing.photo);
		const uploaded = { ...outgoing, imageKey };
		if (outbox.has(outgoing.id)) outbox.set(outgoing.id, uploaded);
		return uploaded;
	}

	async function deliver(queued: OutgoingMessage, attempt = 1): Promise<void> {
		let outgoing = queued;
		try {
			outgoing = await withUploadedPhoto(queued);
			if (!outbox.has(outgoing.id)) return;
			const sent = await sendMessage(conversationId, outgoing);
			outbox.delete(outgoing.id);
			messages = mergeMessages(messages, [sent]);
			onactivity();
		} catch (error) {
			const { status, message } = failureOf(error);
			if (!hasEnded() && isRetryable(status) && attempt < MAX_SEND_ATTEMPTS) {
				await waitBeforeRetry(attempt);
				if (hasEnded() || !outbox.has(outgoing.id)) return;
				return deliver(outgoing, attempt + 1);
			}
			if (isRefusedContent(status)) {
				handBack(outgoing, message);
				return;
			}
			messages = withStatus(messages, outgoing.id, 'failed', message);
		}
	}

	function handBack(outgoing: OutgoingMessage, reason: string) {
		outbox.delete(outgoing.id);
		messages = withoutMessage(messages, outgoing.id);
		if (!hasEnded() && !draft.trim() && !attachment && !outgoing.sticker) {
			draft = outgoing.body;
			rememberDraft();
			if (outgoing.photo) attachment = attachmentOf(outgoing.photo);
		}
		showToast(reason);
	}

	function retry(id: string) {
		const outgoing = outbox.get(id);
		if (!outgoing) return;
		messages = withStatus(messages, id, 'sending');
		void deliver(outgoing);
	}

	function attachmentOf(blob: Blob): Attachment {
		const url = URL.createObjectURL(blob);
		photoUrls.push(url);
		return { blob, url };
	}

	async function choosePhoto(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		stickersOpen = false;
		preparingPhoto = true;
		try {
			attachment = attachmentOf(await prepareChatPhoto(file));
			field?.focus({ preventScroll: true });
		} catch (error) {
			showToast(failureOf(error).message);
		} finally {
			preparingPhoto = false;
		}
	}

	async function post(
		content: { body: string; photo?: Attachment; sticker?: string },
		arrival: Arrival
	) {
		if (!conversation) return;
		const { body, photo, sticker } = content;
		const target = replyingTo;
		const id = crypto.randomUUID();
		const outgoing: OutgoingMessage = {
			id,
			body,
			sticker,
			photo: photo?.blob,
			replyToId: target?.id
		};
		const pending: ThreadMessage = {
			id,
			conversationId,
			senderRole: conversation.role,
			body,
			sticker,
			imageUrl: photo?.url,
			createdAt: new Date().toISOString(),
			reactions: [],
			replyTo: target
				? {
						id: target.id,
						senderRole: target.senderRole,
						body: previewText(target).slice(0, 200)
					}
				: undefined,
			status: 'sending'
		};
		outbox.set(id, outgoing);
		replyingTo = null;
		await appendLive([pending], arrival);
		void deliver(outgoing);
	}

	async function send(event?: SubmitEvent) {
		event?.preventDefault();
		if (!canSend || !conversation) return;
		const body = draft.trim();
		const photo = attachment ?? undefined;
		const from = field && !photo ? snapshotComposer(field) : null;
		draft = '';
		attachment = null;
		stickersOpen = false;
		pinger.reset();
		forgetDraft();
		await post({ body, photo }, from ? { kind: 'sent', from } : { kind: 'received' });
		if (photo) await scrollToBottom();
	}

	async function sendSticker(sticker: string) {
		stickersOpen = false;
		await post({ body: '', sticker }, { kind: 'received' });
		await scrollToBottom();
	}

	async function refreshPhoto(message: ThreadMessage) {
		if (message.status || refreshedPhotos.includes(message.id)) return;
		refreshedPhotos.push(message.id);
		messages = messages.map((each) => (each.id === message.id ? { ...each, imageUrl: '' } : each));
		await catchUp();
	}

	function dayHeading(row: HTMLElement | undefined): HTMLElement | undefined {
		const previous = row?.previousElementSibling;
		return previous instanceof HTMLElement && previous.classList.contains('day')
			? previous
			: undefined;
	}

	function emptiedDayHeading(id: string): HTMLElement | undefined {
		const message = messages.find((candidate) => candidate.id === id);
		if (!message || dayRemains(messages, vanishing, message.createdAt)) return undefined;
		return dayHeading(rows.get(id));
	}

	async function blankReplies(id: string, duration?: number) {
		const quoting = messages.filter(
			(message) => message.replyTo?.id === id && message.replyTo.body
		);
		const echoes = quoting.flatMap((message) => {
			const echo = rows.get(message.id)?.querySelector<HTMLElement>('.echo');
			return echo ? [{ echo, before: echo.getBoundingClientRect() }] : [];
		});
		messages = messages.map((message) =>
			message.replyTo?.id === id
				? { ...message, replyTo: { ...message.replyTo, body: '' } }
				: message
		);
		await tick();
		for (const { echo, before } of echoes) resizeFrom(echo, before, duration);
	}

	async function vanish(id: string, leaveNote = false, audible = false) {
		if (vanishing.has(id)) return;
		vanishing.set(id, leaveNote);
		const bubble = bubbles.get(id);
		const row = rows.get(id);
		const extras = [...(row?.querySelectorAll<HTMLElement>('.chips, .echo, .face') ?? [])];
		await Promise.all(extras.map(clearAway));
		let closing: Promise<unknown> | undefined;
		const closeGap = (duration?: number) => {
			if (!row || closing) return;
			const heading = emptiedDayHeading(id);
			void blankReplies(id, duration);
			closing = Promise.all([
				collapse(row, { duration, leavesNote: leaveNote }),
				heading && collapse(heading, { duration, fades: true })
			]);
		};
		if (bubble) {
			await snapAway(bubble, {
				ondissolve: audible ? playSandSound : undefined,
				onsweep: closeGap
			});
		}
		closeGap();
		await closing;
		messages = leaveNote ? withRemovalNote(messages, id) : withoutMessage(messages, id);
		vanishing.delete(id);
	}

	async function remove(message: ThreadMessage) {
		if (message.status) {
			outbox.delete(message.id);
			await vanish(message.id, false, true);
			return;
		}
		const request = deleteMessage(conversationId, message.id).then(
			() => true,
			() => false
		);
		const [deleted] = await Promise.all([request, vanish(message.id, false, true)]);
		if (deleted) {
			onactivity();
			return;
		}
		messages = mergeMessages(messages, [message]);
		showToast('That message was not deleted. Try again.');
		await tick();
		const restored = bubbles.get(message.id);
		if (restored) popIn(restored, isMine(message) ? 'end' : 'start');
	}

	async function react(message: ThreadMessage, emoji: string) {
		if (!conversation || message.status) return;
		const before = message.reactions;
		const after = toggledLocally(before, emoji, conversation.role);
		messages = withReactions(messages, message.id, after);
		if (after.length > before.length) {
			await tick();
			const chip = rows.get(message.id)?.querySelector<HTMLElement>(`[data-emoji="${emoji}"]`);
			if (chip) burst(chip, emoji);
		}
		try {
			messages = withReactions(
				messages,
				message.id,
				await toggleReaction(conversationId, message.id, emoji)
			);
		} catch {
			messages = withReactions(messages, message.id, before);
			showToast('That reaction did not save. Try again.');
		}
	}

	function startReply(message: ThreadMessage) {
		replyingTo = message;
		field?.focus({ preventScroll: true });
	}

	async function copy(message: ThreadMessage) {
		try {
			await navigator.clipboard.writeText(shownText(message));
			showToast('Copied', { tone: 'info', ms: 1800 });
		} catch {
			showToast('Copy did not work in this browser.');
		}
	}

	function jumpTo(id: string) {
		const row = rows.get(id);
		const bubble = bubbles.get(id);
		if (!row || !bubble) {
			showToast('Load earlier messages to see it.', { tone: 'info' });
			return;
		}
		row.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
		flash(bubble);
	}

	function menuFor(message: ThreadMessage): MenuTarget | null {
		const bubble = bubbles.get(message.id);
		if (!bubble) return null;
		return { id: message.id, anchor: bubble.getBoundingClientRect() };
	}

	function openMenu(event: MouseEvent, message: ThreadMessage) {
		event.preventDefault();
		menu = menuFor(message);
	}

	function closeMenu() {
		const id = menu?.id;
		menu = null;
		const focusMovedOn = document.activeElement === field;
		if (id && !focusMovedOn) bubbles.get(id)?.focus({ preventScroll: true });
	}

	function cancelPress() {
		clearTimeout(pressTimer);
		pressTimer = undefined;
		pressStart = null;
	}

	function onPressStart(event: PointerEvent, message: ThreadMessage) {
		if (event.pointerType !== 'touch') return;
		pressStart = { x: event.clientX, y: event.clientY };
		pressTimer = setTimeout(() => {
			if (!pressStart) return;
			if ('vibrate' in navigator) navigator.vibrate(10);
			menu = menuFor(message);
			cancelPress();
		}, LONG_PRESS_MS);
	}

	function onPressMove(event: PointerEvent) {
		if (!pressStart) return;
		const moved = Math.hypot(event.clientX - pressStart.x, event.clientY - pressStart.y);
		if (moved > LONG_PRESS_SLOP_PX) cancelPress();
	}

	function onBubbleContextMenu(event: MouseEvent, message: ThreadMessage) {
		if (menu?.id === message.id) {
			event.preventDefault();
			return;
		}
		openMenu(event, message);
	}

	function draftKey(): string {
		return `${DRAFT_KEY}${conversationId}`;
	}

	function rememberDraft() {
		try {
			if (draft) sessionStorage.setItem(draftKey(), draft);
			else sessionStorage.removeItem(draftKey());
		} catch {
			return;
		}
	}

	function forgetDraft() {
		try {
			sessionStorage.removeItem(draftKey());
		} catch {
			return;
		}
	}

	function announcePresence(here: boolean) {
		sendRealtime('focus', { topic: here ? `conversation:${conversationId}` : '' });
	}

	function stillInChat(): boolean {
		return document.visibilityState === 'visible' || draft.trim() !== '';
	}

	function onPresence(data: unknown) {
		if (readString(data, 'role') === conversation?.role) return;
		theyAreHere = readBoolean(data, 'here');
		pinger.reset();
		if (theyAreHere) return;
		watch.stopped();
		refreshTyping();
	}

	function emitTyping(signal: TypingSignal | null) {
		if (!signal) return;
		sendRealtime('typing', { conversation_id: conversationId, idle: signal === 'idle' });
	}

	function shareTyping() {
		if (theyAreHere) emitTyping(pinger.next(draft, Date.now()));
	}

	function onInput() {
		rememberDraft();
		shareTyping();
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && stickersOpen) {
			event.preventDefault();
			stickersOpen = false;
			return;
		}
		if (event.key === 'Escape' && replyingTo) {
			event.preventDefault();
			replyingTo = null;
			return;
		}
		if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
			event.preventDefault();
			void send();
		}
	}

	function refreshTyping() {
		clearTimeout(typingTimer);
		const now = Date.now();
		theyAreTyping = watch.isTyping(now);
		if (theyAreTyping) typingTimer = setTimeout(refreshTyping, watch.remaining(now));
	}

	async function heardTyping(data: unknown) {
		if (readBoolean(data, 'idle')) {
			watch.stopped();
			refreshTyping();
			return;
		}
		const appearing = !theyAreTyping && nearBottom();
		watch.heard(Date.now());
		refreshTyping();
		if (appearing) await scrollToBottom();
	}

	function onDeleted(messageId: string) {
		const target = messages.find((message) => message.id === messageId);
		if (!target) return;
		if (menu?.id === messageId) menu = null;
		void vanish(messageId, !isMine(target));
	}

	async function onFrame(type: string, data: unknown) {
		if (type === 'ready') {
			theyAreHere = false;
			pinger.reset();
			if (stillInChat()) announcePresence(true);
			await catchUp();
			return;
		}
		if (!isRecord(data) || data.conversation_id !== conversationId) return;
		if (type === 'presence') {
			onPresence(data);
			return;
		}
		if (type === 'typing') {
			if (readString(data, 'role') !== conversation?.role) await heardTyping(data);
			return;
		}
		if (type === 'message_deleted') {
			onDeleted(readString(data, 'message_id'));
			return;
		}
		if (type === 'reactions') {
			messages = withReactions(
				messages,
				readString(data, 'message_id'),
				parseReactions(readArray(data, 'reactions'))
			);
			return;
		}
		if (type !== 'message') return;
		const incoming = parseMessage(data.message);
		if (messages.some((message) => message.id === incoming.id)) {
			if (!incoming.private) messages = mergeMessages(messages, [incoming]);
			return;
		}
		const fromThem = incoming.senderRole !== 'system' && incoming.senderRole !== conversation?.role;
		if (fromThem) {
			watch.stopped();
			refreshTyping();
		}
		await appendLive([incoming], { kind: 'received' });
		if (fromThem) void acknowledge();
		if (incoming.private) await catchUp();
	}

	function onVisible() {
		if (!stillInChat()) {
			emitTyping(pinger.stop());
			announcePresence(false);
			return;
		}
		announcePresence(true);
		if (document.visibilityState !== 'visible') return;
		void catchUp();
	}

	onMount(() => {
		try {
			draft = sessionStorage.getItem(draftKey()) ?? '';
		} catch {
			draft = '';
		}
		void load();
		const unsubscribe = subscribeRealtime((frame) => {
			void onFrame(frame.type, frame.data);
		});
		document.addEventListener('visibilitychange', onVisible);
		const disarmSand = armSandSound();
		return () => {
			lifecycle.ended = true;
			emitTyping(pinger.stop());
			announcePresence(false);
			unsubscribe();
			clearTimeout(typingTimer);
			cancelPress();
			for (const url of photoUrls) URL.revokeObjectURL(url);
			document.removeEventListener('visibilitychange', onVisible);
			disarmSand();
		};
	});

	function closeMoreOutside(event: PointerEvent) {
		if (moreOpen && event.target instanceof Node && !moreRoot?.contains(event.target))
			moreOpen = false;
	}

	function closeMoreOnEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		moreOpen = false;
		stickersOpen = false;
	}

	function chipIn(node: Element) {
		return scale(node, { start: 0.6, duration: reducedMotion() ? 0 : 200, easing: cubicOut });
	}
</script>

<svelte:window onpointerdown={closeMoreOutside} onkeydown={closeMoreOnEscape} />

<svelte:head>
	<title>{conversation?.counterpartyName ?? 'Conversation'} · Messages · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet loadingThread()}
	<ol class="thread column placeholder" aria-busy="true" aria-label="Loading messages">
		{#each LOADING_BUBBLES as bubble, index (index)}
			<li class="line" class:mine={bubble.mine}>
				{#if !bubble.mine}
					<span class="face"><Skeleton width="32px" height="32px" radius="50%" /></span>
				{/if}
				<Skeleton width={bubble.width} height={bubble.height} radius="18px" />
			</li>
		{/each}
	</ol>
{/snippet}

<section class="screen">
	<header class="head" class:bare={phase === 'error'}>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a class="back" href={resolve('/messages')} aria-label="Back to messages">
			<Icon name="back" size={22} />
		</a>
		{#if conversation}
			<ConversationPeople {conversation} bookingId={latestBookingId} />
			<button
				class="panel-toggle"
				type="button"
				aria-label="Show listing details"
				aria-expanded={listingPanel.open}
				onclick={() => (listingPanel.open = !listingPanel.open)}
			>
				<Icon name="chevron" size={16} />
			</button>
			{@const other = conversation.role === 'guest' ? 'host' : 'guest'}
			<div class="more" bind:this={moreRoot}>
				<button
					class="more-trigger"
					type="button"
					aria-label="More options"
					aria-haspopup="menu"
					aria-expanded={moreOpen}
					onclick={() => (moreOpen = !moreOpen)}
				>
					<Icon name="more" size={22} />
				</button>
				{#if moreOpen}
					<div class="more-menu" role="menu" in:chipIn>
						<button
							type="button"
							role="menuitem"
							onclick={() => {
								moreOpen = false;
								reporting = true;
							}}
						>
							<Icon name="flag" size={18} />
							Report this {other}
						</button>
					</div>
				{/if}
			</div>
			{#key conversation.id}
				<ReportDialog
					bind:open={reporting}
					target={other}
					name={conversation.counterpartyName}
					context={{ conversationId: conversation.id }}
					stayStarted={conversation.damageReportable}
				/>
			{/key}
		{:else}
			<div class="who-placeholder" aria-hidden="true">
				<Skeleton width="44px" height="44px" radius="12px" />
				<span class="who-name"><Skeleton width="96px" height="14px" /></span>
				<span class="who-note"><Skeleton width="160px" height="10px" /></span>
			</div>
			<span class="panel-toggle" aria-hidden="true">
				<Skeleton width="36px" height="36px" radius="50%" />
			</span>
		{/if}
	</header>

	{#if phase === 'loading' && !conversation}
		<div class="viewport">
			<div class="scroll">{@render loadingThread()}</div>
		</div>
		<div class="composer column" aria-hidden="true">
			<div class="entry-placeholder">
				<span class="tool"><Skeleton width="24px" height="24px" radius="6px" /></span>
				<span class="tool"><Skeleton width="24px" height="24px" radius="6px" /></span>
				<span class="field-placeholder"><Skeleton height="100%" radius="inherit" /></span>
			</div>
		</div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else if conversation}
		{#if !realtime.connected}
			<p
				class="reconnecting"
				role="status"
				transition:fly={{ y: -24, duration: reducedMotion() ? 0 : 220, easing: cubicOut }}
			>
				<span class="spinner" aria-hidden="true"></span>
				Reconnecting
			</p>
		{/if}
		<div class="viewport">
			<div
				class="scroll"
				bind:this={scroller}
				{@attach keepEndInView}
				aria-busy={phase === 'loading'}
			>
				{#if phase === 'loading'}
					{@render loadingThread()}
				{:else}
					{#if hasMore}
						<div class="earlier">
							<Button variant="ghost" size="sm" loading={loadingEarlier} onclick={loadEarlier}>
								Load earlier messages
							</Button>
						</div>
					{/if}
					{#if messages.length === 0}
						<div class="empty">
							<img
								src="/icons/chat-bubble.webp"
								alt=""
								width="160"
								height="146"
								draggable="false"
							/>
							<p>No messages yet</p>
						</div>
					{/if}
					<ol
						class="thread column arriving"
						aria-live="polite"
						aria-label="Messages"
						bind:this={threadList}
					>
						{#each messages as message, index (message.id)}
							{#if index === 0 || !sameDay(messages[index - 1]?.createdAt ?? '', message.createdAt)}
								<li class="day" aria-hidden="true">{dayLabel(message.createdAt)}</li>
							{/if}
							{#if message.removed}
								<li class="gone" {@attach register(message.id, rows)}>
									{authorName(message)} deleted a message
								</li>
							{:else if message.senderRole === 'system'}
								<li class="update" {@attach register(message.id, rows)}>
									<p>{message.body}</p>
									{#if message.bookingId && conversation.role !== 'host'}
										<a href={resolve('/trips/[id]', { id: message.bookingId })}>View stay</a>
									{/if}
									<time datetime={message.createdAt}>{clockTime(message.createdAt)}</time>
								</li>
							{:else}
								{@const mine = isMine(message)}
								{@const groups = groupReactions(message.reactions, conversation.role)}
								{@const sticker = stickerNamed(message.sticker)}
								<li class="line" class:mine {@attach register(message.id, rows)}>
									{#if !mine}
										<span class="face">
											{#if runEnds.has(message.id)}
												<span class="portrait" in:chipIn>
													{#if conversation.role === 'host' && conversation.counterpartyId}
														<a
															class="profile"
															href={resolve('/users/[id]', { id: conversation.counterpartyId })}
															aria-label="View {conversation.counterpartyName}'s profile"
														>
															<Avatar
																name={conversation.counterpartyName}
																src={conversation.counterpartyAvatarUrl}
																size="sm"
															/>
														</a>
													{:else}
														<Avatar
															name={conversation.counterpartyName}
															src={conversation.counterpartyAvatarUrl}
															size="sm"
														/>
													{/if}
												</span>
											{/if}
										</span>
									{/if}
									<div class="stack">
										{#if message.replyTo}
											<button
												type="button"
												class="echo"
												class:from-me={message.replyTo.senderRole === conversation.role}
												disabled={!message.replyTo.body}
												aria-label="Replying to {authorName(message.replyTo)}: {message.replyTo
													.body || 'message deleted'}"
												onclick={() => {
													if (message.replyTo) jumpTo(message.replyTo.id);
												}}
											>
												{message.replyTo.body || 'Message deleted'}
											</button>
										{/if}
										<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
										<div
											class="bubble"
											class:tail={runEnds.has(message.id)}
											class:held={menu?.id === message.id}
											class:failed={message.status === 'failed'}
											class:sticker={sticker !== undefined}
											class:photo={message.imageUrl !== undefined}
											tabindex="0"
											role="article"
											aria-label="{authorName(message)}: {sticker?.label ??
												previewText({ ...message, body: shownText(message) })}"
											{@attach register(message.id, bubbles)}
											oncontextmenu={(event) => {
												onBubbleContextMenu(event, message);
											}}
											onpointerdown={(event) => {
												onPressStart(event, message);
											}}
											onpointermove={onPressMove}
											onpointerup={cancelPress}
											onpointercancel={cancelPress}
										>
											{#if message.imageUrl}
												<a
													class="picture"
													href={message.imageUrl}
													target="_blank"
													rel="external noreferrer"
													aria-label="Open photo"
												>
													<img
														src={message.imageUrl}
														alt="Shared in this chat"
														width="240"
														height="240"
														draggable="false"
														onerror={() => void refreshPhoto(message)}
													/>
												</a>
											{/if}
											{#if sticker}
												<StickerArt {sticker} size="160px" />
											{:else if shownText(message)}
												<p>{shownText(message)}</p>
											{:else if !message.imageUrl}
												<p>{previewText(message)}</p>
											{/if}
											{#if message.automatic}
												<span class="auto">
													{message.private ? 'Automatic · Private stay details' : 'Automatic'}
												</span>
											{/if}
											{#if message.status === 'failed'}
												<button
													type="button"
													class="unsent"
													onclick={() => {
														retry(message.id);
													}}
												>
													<Icon name="warn" size={14} /> Not sent. Tap to try again
												</button>
											{:else if message.status === 'sending'}
												<span class="sending">Sending</span>
											{:else}
												<time datetime={message.createdAt}>{clockTime(message.createdAt)}</time>
											{/if}
										</div>
										{#if groups.length > 0}
											<div class="chips">
												{#each groups as group (group.emoji)}
													<button
														type="button"
														class="chip"
														class:on={group.mine}
														data-emoji={group.emoji}
														aria-pressed={group.mine}
														aria-label="{group.emoji} {group.count}{group.mine
															? ', including you'
															: ''}"
														in:chipIn
														onclick={() => react(message, group.emoji)}
													>
														<span>{group.emoji}</span>
														{#if group.count > 1}<span class="count">{group.count}</span>{/if}
													</button>
												{/each}
											</div>
										{/if}
									</div>
								</li>
							{/if}
						{/each}
						{#if theyAreTyping}
							<li class="line typing" aria-hidden="true">
								<span class="face">
									<Avatar
										name={conversation.counterpartyName}
										src={conversation.counterpartyAvatarUrl}
										size="sm"
									/>
								</span>
								<div
									class="bubble dots tail"
									in:scale={{ start: 0.7, duration: reducedMotion() ? 0 : 220, easing: cubicOut }}
								>
									<span></span><span></span><span></span>
								</div>
							</li>
						{/if}
					</ol>
				{/if}
			</div>
		</div>
		<p class="sr-only" role="status">
			{theyAreTyping ? `${conversation.counterpartyName} is typing` : ''}
		</p>
		<form class="composer column" onsubmit={send}>
			{#if replyPace}
				<p class="pace" role="note">
					<span class="pulse" aria-hidden="true"></span>
					{conversation.counterpartyName} usually replies {replyPace}
				</p>
			{/if}
			{#if replyingTo}
				<div
					class="replying"
					class:from-me={replyingTo.senderRole === conversation.role}
					transition:slide={{ duration: reducedMotion() ? 0 : 180 }}
				>
					<div class="replying-text">
						<strong
							>Replying to {authorName(replyingTo) === 'You'
								? 'yourself'
								: authorName(replyingTo)}</strong
						>
						<span>{previewText(replyingTo).slice(0, REPLY_PREVIEW_CHARS)}</span>
					</div>
					<button
						type="button"
						class="cancel"
						aria-label="Cancel reply"
						onmousedown={keepKeyboardUp}
						onclick={() => (replyingTo = null)}
					>
						<Icon name="close" size={18} />
					</button>
				</div>
			{/if}
			{#if stickersOpen}
				<div transition:slide={{ duration: reducedMotion() ? 0 : 180 }}>
					<StickerTray onpick={(name: string) => void sendSticker(name)} />
				</div>
			{/if}
			{#if attachment}
				<div class="attached" transition:slide={{ duration: reducedMotion() ? 0 : 180 }}>
					<img src={attachment.url} alt="Ready to send" width="72" height="72" />
					<button
						type="button"
						class="cancel"
						aria-label="Remove photo"
						onmousedown={keepKeyboardUp}
						onclick={() => (attachment = null)}
					>
						<Icon name="close" size={18} />
					</button>
				</div>
			{/if}
			<input
				bind:this={picker}
				type="file"
				accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
				hidden
				onchange={choosePhoto}
			/>
			<div class="entry">
				<textarea
					bind:this={field}
					bind:value={draft}
					oninput={onInput}
					onkeydown={onKeydown}
					rows="1"
					maxlength={MAX_BODY}
					placeholder="Write a message"
					aria-label="Message to {conversation.counterpartyName}"></textarea>
				<div class="tools">
					<button
						type="button"
						class="tool"
						aria-label="Add a photo"
						aria-busy={preparingPhoto}
						disabled={preparingPhoto}
						onclick={() => picker?.click()}
					>
						{#if preparingPhoto}
							<span class="spinner" aria-hidden="true"></span>
						{:else}
							<Icon name="image" size={22} />
						{/if}
					</button>
					<button
						type="button"
						class="tool"
						aria-label="Otter stickers"
						aria-expanded={stickersOpen}
						onmousedown={keepKeyboardUp}
						onclick={() => (stickersOpen = !stickersOpen)}
					>
						<Icon name="sticker" size={22} />
					</button>
				</div>
				<button
					type="submit"
					class="send"
					aria-label="Send"
					disabled={!canSend}
					onmousedown={keepKeyboardUp}
				>
					<svg
						viewBox="0 0 24 24"
						width="20"
						height="20"
						fill="none"
						stroke="currentColor"
						stroke-width="2.2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg
					>
				</button>
			</div>
		</form>
	{/if}
</section>

{#if menu && menuMessage && conversation}
	{@const target = menuMessage}
	<MessageMenu
		anchor={menu.anchor}
		side={isMine(target) ? 'end' : 'start'}
		mine={isMine(target)}
		failed={target.status === 'failed'}
		reacted={target.reactions
			.filter((reaction) => reaction.role === conversation?.role)
			.map((reaction) => reaction.emoji)}
		onreact={(emoji: string) => {
			void react(target, emoji);
		}}
		onreply={() => {
			startReply(target);
		}}
		oncopy={() => void copy(target)}
		ondelete={() => {
			void remove(target);
		}}
		onretry={() => {
			retry(target.id);
		}}
		copyable={shownText(target) !== ''}
		onclose={closeMenu}
	/>
{/if}

<style>
	.screen {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}
	.column,
	.earlier {
		box-sizing: border-box;
		width: 100%;
		max-width: 760px;
		margin-inline: auto;
		padding-inline: 20px;
	}
	.head {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr) 44px;
		align-items: start;
		gap: 8px;
		padding: 12px 16px 10px;
		box-shadow: 0 1px 0 var(--bg-hairline);
	}
	.head.bare {
		box-shadow: none;
	}
	.back {
		display: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-pill);
		color: inherit;
	}
	.back:focus-visible,
	.more-trigger:focus-visible,
	.more-menu button:focus-visible,
	.send:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.more {
		position: relative;
		grid-column: 3;
	}
	.panel-toggle {
		display: none;
	}
	.more-trigger {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.more-menu {
		position: absolute;
		top: calc(100% + 4px);
		right: 0;
		z-index: 10;
		padding: 6px;
		border-radius: 18px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		transform-origin: top right;
	}
	.more-menu button {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: 0 14px;
		border: 0;
		border-radius: 12px;
		background: transparent;
		color: var(--bg-error);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		white-space: nowrap;
		cursor: pointer;
	}
	@media (hover: hover) {
		.more-trigger:hover,
		.more-menu button:hover {
			background: var(--bg-sunken);
		}
	}
	.pace {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		margin: 0 0 8px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.pulse {
		position: relative;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--bg-verified);
	}
	.pulse::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: inherit;
		animation: ripple 2.4s ease-out infinite;
	}
	.reconnecting {
		position: fixed;
		top: calc(env(safe-area-inset-top) + 8px);
		left: 50%;
		z-index: 80;
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0;
		padding: 10px 18px 10px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-on-primary);
		font-size: 14px;
		font-weight: 500;
		white-space: nowrap;
		translate: -50% 0;
	}
	.spinner {
		width: 14px;
		height: 14px;
		border: 2px solid currentColor;
		border-right-color: transparent;
		border-radius: 50%;
		animation: spin 700ms linear infinite;
	}
	@keyframes spin {
		to {
			rotate: 360deg;
		}
	}
	.viewport {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}
	.arriving {
		animation: thread-in var(--motion-page) linear;
	}
	@keyframes thread-in {
		from {
			opacity: 0;
		}
	}
	.scroll {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow-y: auto;
		overflow-x: hidden;
		overscroll-behavior: contain;
		-webkit-user-select: none;
		user-select: none;
		-webkit-touch-callout: none;
	}
	@media (max-width: 720px) {
		.screen {
			flex: 1;
			min-height: 100dvh;
		}
		.head,
		.composer {
			position: sticky;
			z-index: 5;
			background: var(--bg-ground);
		}
		.head {
			top: 0;
		}
		.composer {
			bottom: 0;
		}
		.scroll {
			overflow: visible;
			overflow-anchor: none;
			overscroll-behavior: auto;
		}
	}
	:global(:root[data-keyboard-open]) .scroll {
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	:global(:root[data-keyboard-open]) .head {
		touch-action: none;
	}
	.earlier {
		display: flex;
		justify-content: center;
		padding-block: 8px;
	}
	.empty {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16px;
		padding: 24px 20px;
		color: var(--bg-ink-2);
		text-align: center;
		text-wrap: pretty;
	}
	.empty img {
		width: 160px;
		height: auto;
		user-select: none;
		animation: thread-in var(--motion-page) linear;
	}
	.empty p {
		margin: 0;
		animation: thread-in var(--motion-page) linear;
	}
	.thread {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-block: 0;
		padding-block: 8px 12px;
		list-style: none;
	}
	.who-placeholder {
		display: flex;
		grid-column: 2;
		flex-direction: column;
		align-items: center;
	}
	.who-name,
	.who-note {
		display: flex;
		align-items: center;
		height: 20px;
	}
	.who-name {
		height: 26px;
		margin-top: 8px;
	}
	.entry-placeholder {
		display: flex;
		align-items: center;
		height: 48px;
	}
	.field-placeholder {
		flex: 1;
		height: 100%;
		margin-left: 4px;
		overflow: hidden;
		border-radius: 24px;
	}
	.placeholder {
		flex: 1;
		justify-content: flex-end;
		gap: 10px;
		overflow: hidden;
	}
	.placeholder .line {
		align-items: flex-end;
	}
	.day {
		align-self: center;
		margin: 12px 0 4px;
		color: var(--bg-ink-2);
		font-size: 12px;
	}
	.line {
		display: flex;
		align-items: flex-end;
		gap: 8px;
	}
	.line.mine {
		justify-content: flex-end;
	}
	.face {
		display: flex;
		flex: 0 0 32px;
	}
	.face :global(.bg-avatar) {
		width: 32px;
		height: 32px;
		font-size: 14px;
	}
	.portrait {
		display: flex;
		align-self: flex-end;
	}
	.profile {
		display: flex;
		align-self: flex-end;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: none;
		color: inherit;
		text-decoration: none;
		cursor: pointer;
	}
	.profile:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.stack {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		max-width: 78%;
		min-width: 0;
	}
	.mine .stack {
		align-items: flex-end;
	}
	.bubble {
		box-sizing: border-box;
		max-width: 100%;
		padding: 10px 14px;
		border-radius: 18px 18px 18px 6px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		transition:
			transform var(--bg-card-time) var(--bg-card-ease),
			box-shadow var(--bg-card-time) var(--bg-card-ease);
	}
	.line .bubble {
		position: relative;
		border-radius: 18px;
		background: var(--bg-bubble-received);
	}
	.line.mine .bubble {
		background: var(--bg-bubble-sent);
		color: var(--bg-bubble-sent-ink);
	}
	.line .bubble:not(.held) {
		box-shadow: none;
	}
	.line .bubble.tail::after {
		content: '';
		position: absolute;
		bottom: 0;
		left: -5px;
		width: 20px;
		height: 18px;
		background: inherit;
		clip-path: path('M5 0C5 8 4.5 14 0 18C5 18.5 9.5 17 12.5 14.5L20 8L14 0Z');
		pointer-events: none;
	}
	.line.mine .bubble.tail::after {
		right: -5px;
		left: auto;
		transform: scaleX(-1);
	}
	.line .bubble.photo {
		padding: 4px;
	}
	.bubble.photo p,
	.bubble.photo time,
	.bubble.photo .sending,
	.bubble.photo .unsent {
		padding-inline: 10px;
	}
	.bubble.photo p {
		max-width: 220px;
		padding-top: 6px;
	}
	.picture {
		display: block;
		-webkit-touch-callout: none;
	}
	.picture img {
		display: block;
		width: min(240px, 60vw);
		height: auto;
		aspect-ratio: 1;
		border-radius: 14px;
		object-fit: cover;
	}
	.picture:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	.line .bubble.sticker {
		padding: 0;
		background: none;
		color: var(--bg-ink);
	}
	.bubble.held {
		transform: scale(1.02);
		box-shadow: var(--bg-shadow-raised);
	}
	.bubble.failed {
		opacity: 0.8;
	}
	.bubble:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.bubble p {
		margin: 0;
		font-size: 15px;
		line-height: 1.4;
		overflow-wrap: anywhere;
		white-space: pre-wrap;
	}
	.bubble time,
	.auto,
	.sending {
		display: block;
		margin-top: 4px;
		font-size: 11px;
		opacity: 0.65;
	}
	.mine .bubble time,
	.mine .auto,
	.mine .sending {
		opacity: 0.85;
	}
	.sending {
		animation: appear-late 200ms 700ms backwards;
	}
	.echo {
		display: -webkit-box;
		box-sizing: border-box;
		max-width: 88%;
		margin-bottom: 3px;
		padding: 7px 12px;
		overflow: hidden;
		border: 0;
		border-radius: 16px;
		background: var(--bg-bubble-received);
		box-shadow: var(--bg-shadow-rest);
		color: var(--bg-ink);
		font: inherit;
		font-size: 13px;
		line-height: 1.35;
		text-align: left;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		opacity: 0.45;
		cursor: pointer;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		transition: opacity var(--bg-hover-time) var(--bg-hover-ease);
	}
	.echo.from-me {
		background: var(--bg-bubble-sent);
		color: var(--bg-bubble-sent-ink);
	}
	.echo:disabled {
		max-width: none;
		white-space: nowrap;
		font-style: italic;
		cursor: default;
	}
	.echo:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
		opacity: 0.8;
	}
	@media (hover: hover) {
		.echo:not(:disabled):hover {
			opacity: 0.7;
		}
	}
	.unsent {
		display: flex;
		align-items: center;
		gap: 4px;
		margin-top: 6px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 12px;
		font-weight: 600;
		text-decoration: underline;
		cursor: pointer;
	}
	.chips {
		position: relative;
		z-index: 1;
		display: flex;
		box-sizing: border-box;
		max-width: 100%;
		gap: 4px;
		margin-top: -8px;
		padding: 2px 8px;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
	}
	.chips::-webkit-scrollbar {
		display: none;
	}
	.chip {
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		gap: 3px;
		min-height: 26px;
		padding: 2px 8px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow:
			0 0 0 2px var(--bg-ground),
			var(--bg-shadow-rest);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		line-height: 1;
		cursor: pointer;
	}
	.chip.on {
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
	}
	.chip .count {
		font-size: 12px;
		font-weight: 600;
	}
	.chip:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.dots {
		display: flex;
		gap: 4px;
		padding: 14px 16px;
	}
	.dots span {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--bg-ink-3);
		animation: wave 1.2s ease-in-out infinite;
	}
	.dots span:nth-child(2) {
		animation-delay: 0.15s;
	}
	.dots span:nth-child(3) {
		animation-delay: 0.3s;
	}
	.gone {
		align-self: flex-start;
		margin: 2px 0 2px 52px;
		color: var(--bg-ink-3);
		font-size: 13px;
		font-style: italic;
		line-height: 19px;
		animation: settle-down 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.update {
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: center;
		gap: 2px;
		max-width: 90%;
		margin: 6px 0;
		padding: 10px 16px;
		border-radius: 16px;
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		text-align: center;
	}
	.update p {
		margin: 0;
		font-size: 14px;
		overflow-wrap: anywhere;
	}
	.update a {
		color: inherit;
		font-size: 14px;
		font-weight: 600;
	}
	.update time {
		font-size: 11px;
		opacity: 0.75;
	}
	.composer {
		padding-block: 10px calc(32px + env(safe-area-inset-bottom));
	}
	.replying {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 8px;
		padding: 8px 8px 8px 14px;
		border-radius: 12px;
		background: color-mix(in srgb, var(--bg-card) 55%, var(--bg-ground));
		color: color-mix(in srgb, var(--bg-ink) 55%, var(--bg-ground));
	}
	.replying.from-me {
		background: var(--bg-bubble-sent);
		color: var(--bg-bubble-sent-ink);
	}
	.replying-text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		font-size: 13px;
	}
	.replying-text strong {
		font-weight: 600;
	}
	.replying-text span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.cancel {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	.cancel:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	.attached {
		position: relative;
		width: fit-content;
		margin-bottom: 8px;
	}
	.attached img {
		display: block;
		border-radius: 12px;
		object-fit: cover;
	}
	.attached .cancel {
		position: absolute;
		top: -6px;
		right: -14px;
		width: 28px;
		height: 28px;
		background: var(--bg-ink);
		color: var(--bg-ground);
	}
	.tools {
		display: flex;
		order: -1;
		margin-right: 4px;
	}
	.tool {
		display: grid;
		place-items: center;
		width: 40px;
		height: 48px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink-2);
		cursor: pointer;
	}
	.tool[aria-expanded='true'] {
		color: var(--bg-ink);
	}
	.tool:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	.entry {
		position: relative;
		display: flex;
		align-items: flex-end;
	}
	.send {
		position: absolute;
		right: 5px;
		bottom: 5px;
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		color: var(--bg-on-primary);
		cursor: pointer;
		transition: opacity var(--bg-hover-time) var(--bg-hover-ease);
	}
	.send:disabled {
		cursor: default;
		opacity: 0.25;
	}
	textarea {
		flex: 1;
		box-sizing: border-box;
		min-width: 0;
		max-height: 140px;
		min-height: 48px;
		padding: 13px 52px 13px 18px;
		border: 0;
		border-radius: 24px;
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		line-height: 22px;
		resize: none;
		field-sizing: content;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	@keyframes wave {
		0%,
		60%,
		100% {
			opacity: 0.35;
			transform: translateY(0);
		}
		30% {
			opacity: 1;
			transform: translateY(-4px);
		}
	}
	@keyframes glow {
		0%,
		60%,
		100% {
			opacity: 0.35;
		}
		30% {
			opacity: 1;
		}
	}
	@keyframes ripple {
		from {
			opacity: 0.6;
			transform: scale(1);
		}
		to {
			opacity: 0;
			transform: scale(2.6);
		}
	}
	@keyframes settle-down {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
	}
	@keyframes appear-late {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pace,
		.viewport .pace,
		.arriving,
		.gone,
		.empty img,
		.empty p,
		.pulse::after,
		.sending {
			animation: none;
		}
		.spinner {
			animation-duration: 1.6s;
		}
		.dots span {
			animation-name: glow;
			animation-duration: 2.4s;
		}
		.bubble.held {
			transform: none;
		}
	}
	@media (max-width: 960px) {
		.back {
			display: flex;
		}
	}
	@media (max-width: 720px) {
		.head {
			padding: max(4px, env(safe-area-inset-top)) 8px 6px;
		}
		.column,
		.earlier {
			padding-inline: 12px;
		}
		.composer {
			padding-block: 8px calc(18px + env(safe-area-inset-bottom));
		}
		.face {
			flex-basis: 36px;
		}
		.face :global(.bg-avatar) {
			width: 36px;
			height: 36px;
			font-size: 16px;
		}
	}
	:global(:root[data-keyboard-open]) .composer {
		padding-bottom: 8px;
	}
	@media (min-width: 961px) {
		.head {
			display: flex;
			align-items: center;
			box-sizing: border-box;
			height: var(--messages-head-height);
			padding: 0 24px;
		}
		.more {
			margin-left: auto;
		}
		.column,
		.earlier {
			max-width: none;
			padding-inline: 24px;
		}
		.stack {
			max-width: min(78%, 600px);
		}
		.composer {
			padding-bottom: 24px;
		}
		.composer .pace {
			margin: 0 0 -12px;
			padding: 10px 12px 22px;
			border-radius: 16px 16px 0 0;
			background: var(--bg-sunken);
		}
		.entry {
			display: grid;
			grid-template-columns: 1fr auto;
			align-items: end;
			border: 1px solid var(--bg-ink-2);
			border-radius: 12px;
			background: var(--bg-ground);
		}
		.entry:focus-within {
			border-color: var(--bg-ink);
			box-shadow: 0 0 0 1px var(--bg-ink);
		}
		textarea {
			grid-column: 1 / -1;
			min-height: 64px;
			padding: 18px 20px 8px;
			border-radius: 12px;
			background: transparent;
		}
		textarea:focus-visible {
			outline: none;
		}
		.entry-placeholder {
			height: 116px;
		}
		.entry-placeholder .tool {
			display: none;
		}
		.field-placeholder {
			margin-left: 0;
			border-radius: 12px;
		}
		.tools {
			order: 0;
			margin: 0 0 11px 10px;
		}
		.tool {
			height: 40px;
		}
		.who-placeholder {
			display: grid;
			grid-template-columns: auto auto;
			column-gap: 16px;
			align-items: center;
			justify-items: start;
		}
		.who-placeholder > :global(:first-child) {
			grid-row: 1 / 3;
		}
		.who-name {
			height: 24px;
			margin-top: 0;
		}
		.send {
			position: static;
			margin: 0 12px 12px;
		}
	}
	@media (min-width: 1200px) {
		.panel-toggle {
			display: grid;
			flex: none;
			place-items: center;
			width: 36px;
			height: 36px;
			padding: 0;
			border: 0;
			border-radius: 50%;
			background: var(--bg-sunken);
			color: var(--bg-ink);
			cursor: pointer;
		}
		.panel-toggle:focus-visible {
			outline: 2px solid var(--bg-focus);
			outline-offset: 2px;
		}
	}
</style>
