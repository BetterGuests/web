<script lang="ts">
	import CloseButton from '#lib/brand/components/CloseButton.svelte';
	import { tick } from 'svelte';
	import Modal from '#lib/components/Modal.svelte';
	import NotificationList from '#lib/components/NotificationList.svelte';
	import { popIn, popOut } from '#lib/ui/motion.ts';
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
		if (!notificationsOverlay.open || sheet) return;
		returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		void tick().then(() => panel?.focus({ preventScroll: true }));
		return () => {
			if (returnFocus?.isConnected) returnFocus.focus();
			returnFocus = null;
		};
	});

	function handleKey(event: KeyboardEvent) {
		if (!sheet && notificationsOverlay.open && event.key === 'Escape') closeNotifications();
	}

	function handlePointer(event: PointerEvent) {
		if (!notificationsOverlay.open || sheet) return;
		const target = event.target;
		if (!(target instanceof Element)) return;
		if (target.closest('[data-notifications-panel], [data-notifications-anchor]')) return;
		closeNotifications();
	}
</script>

<svelte:window onkeydown={handleKey} onpointerdown={handlePointer} />

{#if sheet}
	<Modal open={notificationsOverlay.open} title="Notifications" sheet onclose={closeNotifications}>
		<NotificationList onopen={closeNotifications} />
	</Modal>
{:else if notificationsOverlay.open}
	<div
		class="panel"
		data-notifications-panel
		role="dialog"
		aria-label="Notifications"
		tabindex="-1"
		style:top={besideMenu ? `${besideMenu.top}px` : undefined}
		style:right={besideMenu ? `${besideMenu.right}px` : undefined}
		bind:this={panel}
		in:popIn
		out:popOut
	>
		<header>
			<CloseButton onclick={closeNotifications} />
			<h2>Notifications</h2>
		</header>
		<div class="body">
			<NotificationList onopen={closeNotifications} />
		</div>
	</div>
{/if}

<style>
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
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: var(--bg-shadow-floating);
	}
	.panel:focus {
		outline: none;
	}
	header {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px;
	}
	h2 {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 16px;
		font-weight: 500;
		line-height: 1.3;
		letter-spacing: -0.03em;
	}
	.body {
		flex: 1 1 auto;
		padding: 8px 16px 20px;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
</style>
