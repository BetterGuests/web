<script lang="ts">
	import { tick } from 'svelte';
	import { cubicIn, cubicOut } from 'svelte/easing';
	import { fade, type TransitionConfig } from 'svelte/transition';
	import Icon from '#lib/components/Icon.svelte';
	import NotificationList from '#lib/components/NotificationList.svelte';
	import { cssMs, motionMs, popIn, popOut, prefersReducedMotion } from '#lib/ui/motion.ts';
	import { closeNotifications, notificationsOverlay } from '#lib/ui/notificationsOverlay.svelte.ts';

	const SHEET_QUERY = '(max-width: 720px)';
	const PANEL_WIDTH = 440;
	const MENU_GAP = 12;
	const EDGE = 16;

	let panel = $state<HTMLElement>();
	let sheet = $state(false);
	let returnFocus: HTMLElement | null = null;

	const besideMenu = $derived.by(() => {
		const anchor = notificationsOverlay.anchor;
		if (sheet || !anchor || typeof window === 'undefined') return null;
		if (anchor.left - MENU_GAP - PANEL_WIDTH < EDGE) return null;
		return { top: anchor.top, right: window.innerWidth - anchor.left + MENU_GAP };
	});

	$effect(() => {
		const query = matchMedia(SHEET_QUERY);
		sheet = query.matches;
		const update = (event: MediaQueryListEvent) => {
			sheet = event.matches;
		};
		query.addEventListener('change', update);
		return () => {
			query.removeEventListener('change', update);
		};
	});

	$effect(() => {
		if (!notificationsOverlay.open) return;
		returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		void tick().then(() => panel?.focus({ preventScroll: true }));
		return () => {
			if (returnFocus?.isConnected) returnFocus.focus();
			returnFocus = null;
		};
	});

	function handleKey(event: KeyboardEvent) {
		if (notificationsOverlay.open && event.key === 'Escape') closeNotifications();
	}

	function handlePointer(event: PointerEvent) {
		if (!notificationsOverlay.open || sheet) return;
		const target = event.target;
		if (!(target instanceof Element)) return;
		if (target.closest('[data-notifications-panel], [data-notifications-anchor]')) return;
		closeNotifications();
	}

	function sheetSlide(entering: boolean) {
		return (): TransitionConfig => ({
			duration: prefersReducedMotion()
				? 0
				: entering
					? cssMs('--spring-sheet-time', 400)
					: cssMs('--motion-base', 200),
			easing: entering ? cubicOut : cubicIn,
			css: (_t: number, u: number) => `transform: translateY(${u * 100}%)`
		});
	}

	const enter = (node: HTMLElement) => (sheet ? sheetSlide(true)() : popIn(node));
	const leave = (node: HTMLElement) => (sheet ? sheetSlide(false)() : popOut(node));
</script>

<svelte:window onkeydown={handleKey} onpointerdown={handlePointer} />

{#if notificationsOverlay.open}
	{#if sheet}
		<div
			class="scrim"
			aria-hidden="true"
			onclick={closeNotifications}
			transition:fade={{ duration: motionMs(200) }}
		></div>
	{/if}
	<div
		class="panel"
		class:sheet
		data-notifications-panel
		role="dialog"
		aria-modal={sheet}
		aria-label="Notifications"
		tabindex="-1"
		style:top={besideMenu ? `${besideMenu.top}px` : undefined}
		style:right={besideMenu ? `${besideMenu.right}px` : undefined}
		bind:this={panel}
		in:enter
		out:leave
	>
		{#if sheet}<div class="grabber" aria-hidden="true"></div>{/if}
		<header>
			<h2>Notifications</h2>
			<button class="close" type="button" aria-label="Close" onclick={closeNotifications}>
				<Icon name="close" size={18} />
			</button>
		</header>
		<div class="body">
			<NotificationList onopen={closeNotifications} />
		</div>
	</div>
{/if}

<style>
	:global(body:has(.panel.sheet[data-notifications-panel])) {
		overflow: hidden;
	}
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 80;
		background: rgba(21, 18, 15, 0.55);
	}
	.panel {
		position: fixed;
		top: 84px;
		right: 24px;
		z-index: 81;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 440px;
		max-height: min(640px, calc(100dvh - 108px));
		overflow: hidden;
		border-radius: 28px;
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: var(--bg-shadow-floating);
	}
	.panel:focus {
		outline: none;
	}
	.panel.sheet {
		top: auto;
		right: 0;
		bottom: 0;
		left: 0;
		width: 100%;
		max-height: 88dvh;
		padding-bottom: env(safe-area-inset-bottom);
		border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
	}
	.grabber {
		width: 36px;
		height: 5px;
		margin: 8px auto 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-hairline);
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16px 16px 8px 22px;
	}
	h2 {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 22px;
		font-weight: 500;
		letter-spacing: -0.04em;
	}
	.close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.close:hover {
		background: var(--bg-sunken);
	}
	.close:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.body {
		flex: 1 1 auto;
		padding: 8px 16px 20px;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
</style>
