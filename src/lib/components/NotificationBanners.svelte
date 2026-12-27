<script lang="ts">
	import { fly } from 'svelte/transition';
	import { flip } from 'svelte/animate';
	import { MediaQuery } from 'svelte/reactivity';
	import { cubicIn, cubicOut } from 'svelte/easing';
	import {
		bannerDock,
		banners,
		type Banner,
		dismissBanner,
		pauseBanners,
		resumeBanners,
		undoBanner
	} from '#lib/notifications/banners.svelte.ts';
	import { motionMs } from '#lib/ui/motion.ts';

	const SWIPE_DISMISS_PX = 80;
	const DRAG_THRESHOLD_PX = 6;

	let stack = $state<HTMLDivElement>();
	let drag = $state<{ id: number; x: number; y: number; dx: number; dy: number } | null>(null);
	let swiped = false;

	const narrow = new MediaQuery('max-width: 640px');
	const fromBottom = $derived(narrow.current && bannerDock.requests > 0);
	const edge = $derived(fromBottom ? 1 : -1);

	$effect(() => {
		const count = banners.items.length;
		if (!stack) return;
		if (stack.matches(':popover-open')) stack.hidePopover();
		if (count > 0) stack.showPopover();
	});

	function holdForAttention() {
		pauseBanners('attention');
	}

	function releaseAttention() {
		resumeBanners('attention');
	}

	function holdWhileHidden() {
		if (document.visibilityState === 'hidden') pauseBanners('hidden');
		else resumeBanners('hidden');
	}

	$effect(holdWhileHidden);

	function startDrag(event: PointerEvent, id: number) {
		if (event.button !== 0) return;
		swiped = false;
		drag = { id, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
	}

	function moveDrag(event: PointerEvent) {
		if (!drag) return;
		const dx = Math.max(0, event.clientX - drag.x);
		const dy = edge * Math.max(0, edge * (event.clientY - drag.y));
		if (!swiped && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
			swiped = true;
			(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		}
		drag = { ...drag, dx, dy };
	}

	function endDrag() {
		if (!drag) return;
		const { id, dx, dy } = drag;
		drag = null;
		if (dx > SWIPE_DISMISS_PX || Math.abs(dy) > SWIPE_DISMISS_PX / 2) dismissBanner(id);
	}

	function wasSwipe(event: MouseEvent): boolean {
		if (!swiped) return false;
		event.preventDefault();
		swiped = false;
		return true;
	}

	function openBanner(event: MouseEvent, id: number) {
		if (!wasSwipe(event)) dismissBanner(id);
	}

	function undo(event: MouseEvent, id: number) {
		if (!wasSwipe(event)) undoBanner(id);
	}

	function closeOnEscape(event: KeyboardEvent, id: number) {
		if (event.key === 'Escape') dismissBanner(id);
	}

	function offsetFor(id: number): string | undefined {
		if (drag?.id !== id) return undefined;
		return `${drag.dx}px ${drag.dy}px`;
	}
</script>

<svelte:document onvisibilitychange={holdWhileHidden} />

{#snippet picture(item: Banner)}
	<span class="icon" class:round={item.round} class:photo={!item.icon.startsWith('/icons/')}>
		<img src={item.icon} alt="" draggable="false" />
		{#if item.check}
			<span class="check" aria-hidden="true">
				<svg viewBox="0 0 24 24" width="12" height="12">
					<path
						d="M5 12.5l4.5 4.5L19 7.5"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</span>
		{/if}
	</span>
{/snippet}

{#snippet words(item: Banner)}
	<span class="text">
		<strong>{item.title}</strong>
		{#if item.body}<span class="body">{item.body}</span>{/if}
	</span>
{/snippet}

<div
	bind:this={stack}
	class="stack"
	class:from-bottom={fromBottom}
	popover="manual"
	role="region"
	aria-label="Notifications"
	aria-live="polite"
	onpointerenter={holdForAttention}
	onpointerleave={releaseAttention}
	onfocusin={holdForAttention}
	onfocusout={releaseAttention}
>
	{#each banners.items as item (item.id)}
		<article
			class="banner"
			class:dragging={drag?.id === item.id}
			style:translate={offsetFor(item.id)}
			onpointerdown={(event) => {
				startDrag(event, item.id);
			}}
			onpointermove={moveDrag}
			onpointerup={endDrag}
			onpointercancel={endDrag}
			in:fly={{ y: edge * 24, duration: motionMs(320), easing: cubicOut }}
			out:fly={{ x: 48, duration: motionMs(180), easing: cubicIn }}
			animate:flip={{ duration: motionMs(220) }}
		>
			{#if item.href && !item.undo}
				<a
					class="main"
					href={item.href}
					draggable="false"
					onclick={(event) => {
						openBanner(event, item.id);
					}}
					onkeydown={(event) => {
						closeOnEscape(event, item.id);
					}}
				>
					{@render picture(item)}
					{@render words(item)}
					{#if item.action}<span class="action">{item.action}</span>{/if}
				</a>
			{:else}
				<div class="main">
					{@render picture(item)}
					{@render words(item)}
					{#if item.undo}
						<button
							type="button"
							class="action"
							onclick={(event) => {
								undo(event, item.id);
							}}
							onkeydown={(event) => {
								closeOnEscape(event, item.id);
							}}
						>
							{item.undoLabel ?? 'Undo'}
						</button>
					{/if}
				</div>
			{/if}
			<button
				type="button"
				class="close"
				aria-label="Dismiss notification"
				onclick={() => {
					dismissBanner(item.id);
				}}
			>
				<svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true">
					<path
						d="M6 6l12 12M18 6L6 18"
						fill="none"
						stroke="currentColor"
						stroke-width="3"
						stroke-linecap="round"
					/>
				</svg>
			</button>
		</article>
	{/each}
</div>

<style>
	.stack {
		position: fixed;
		inset: calc(16px + env(safe-area-inset-top)) 16px auto auto;
		z-index: 90;
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: min(380px, calc(100% - 32px));
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		overflow: visible;
		pointer-events: none;
	}
	.banner {
		position: relative;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: color-mix(in srgb, var(--bg-card) 78%, transparent);
		box-shadow:
			inset 0 0 0 1px var(--bg-glass-edge),
			var(--bg-shadow-floating);
		color: var(--bg-ink);
		backdrop-filter: blur(24px) saturate(180%);
		pointer-events: auto;
		touch-action: none;
		user-select: none;
		transition: translate var(--bg-card-time) var(--bg-card-ease);
	}
	.banner.dragging {
		transition: none;
	}
	.main {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 12px 12px 14px;
		border-radius: inherit;
		color: inherit;
		text-decoration: none;
	}
	.main:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.icon {
		flex-shrink: 0;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 11px;
		background: var(--bg-sunken);
		position: relative;
	}
	.icon.round {
		border-radius: 50%;
	}
	.icon img {
		width: 30px;
		height: 30px;
		object-fit: contain;
	}
	.icon.round img,
	.icon.photo img {
		width: 100%;
		height: 100%;
		border-radius: inherit;
		object-fit: cover;
	}
	.check {
		position: absolute;
		right: -4px;
		bottom: -4px;
		display: grid;
		place-items: center;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: var(--bg-primary);
		box-shadow: 0 0 0 2px var(--bg-card);
		color: var(--bg-on-primary);
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 1px;
		min-width: 0;
	}
	strong {
		display: -webkit-box;
		overflow: hidden;
		font-size: 14px;
		font-weight: 600;
		line-height: 1.3;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}
	.body {
		display: -webkit-box;
		overflow: hidden;
		overflow-wrap: anywhere;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.35;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}
	.action {
		flex-shrink: 0;
		align-self: center;
		padding: 6px 12px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		color: inherit;
		font-family: inherit;
		line-height: inherit;
		background: color-mix(in srgb, var(--bg-ink) 8%, transparent);
		font-size: 12px;
		font-weight: 600;
		white-space: nowrap;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.close {
		position: absolute;
		top: -6px;
		left: -6px;
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink-2);
		cursor: pointer;
		opacity: 0;
		transition: opacity var(--bg-hover-time) var(--bg-hover-ease);
	}
	.banner:focus-within .close,
	.close:focus-visible {
		opacity: 1;
	}
	button.action {
		cursor: pointer;
	}
	button.action:focus-visible,
	.close:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.banner:hover .close {
			opacity: 1;
		}
		a.main:hover .action,
		button.action:hover {
			background: color-mix(in srgb, var(--bg-ink) 14%, transparent);
		}
	}
	@media (max-width: 640px) {
		.stack {
			inset: calc(8px + env(safe-area-inset-top)) 8px auto 8px;
			width: auto;
		}
		.stack.from-bottom {
			inset: auto 8px calc(8px + env(safe-area-inset-bottom)) 8px;
			flex-direction: column-reverse;
		}
	}
</style>
