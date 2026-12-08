<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { REACTION_EMOJI } from '#lib/api/messages.ts';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';
	import { isTypingTarget } from '#lib/ui/keyboardViewport.ts';

	const EDGE_PX = 12;
	const GAP_PX = 8;
	const STAGGER_MS = 22;

	interface Box {
		readonly left: number;
		readonly top: number;
	}

	interface Props {
		anchor: DOMRect;
		side: 'start' | 'end';
		mine: boolean;
		failed: boolean;
		copyable?: boolean;
		reacted: readonly string[];
		onreact: (emoji: string) => void;
		onreply: () => void;
		oncopy: () => void;
		ondelete: () => void;
		onretry: () => void;
		onclose: () => void;
	}

	let {
		anchor,
		side,
		mine,
		failed,
		copyable = true,
		reacted,
		onreact,
		onreply,
		oncopy,
		ondelete,
		onretry,
		onclose
	}: Props = $props();

	let menu = $state<HTMLDivElement>();
	let reactionsBar = $state<HTMLDivElement>();
	let actionsList = $state<HTMLDivElement>();
	let reactionsAt = $state<Box>({ left: 0, top: 0 });
	let actionsAt = $state<Box>({ left: 0, top: 0 });
	let placed = $state(false);

	function alongside(width: number): number {
		const preferred = side === 'end' ? anchor.right - width : anchor.left;
		return Math.min(Math.max(EDGE_PX, preferred), window.innerWidth - width - EDGE_PX);
	}

	function place() {
		const reactions = reactionsBar?.getBoundingClientRect() ?? new DOMRect();
		const actions = actionsList?.getBoundingClientRect() ?? new DOMRect();
		const reactionsGap = reactions.height ? reactions.height + GAP_PX : 0;
		const fitsAbove = anchor.top - reactionsGap >= EDGE_PX;
		let reactionsTop = fitsAbove ? anchor.top - reactionsGap : anchor.bottom + GAP_PX;
		let actionsTop = fitsAbove ? anchor.bottom + GAP_PX : reactionsTop + reactionsGap;
		const visible = window.visualViewport;
		const visibleBottom = visible ? visible.offsetTop + visible.height : window.innerHeight;
		const bottomLimit = visibleBottom - EDGE_PX;
		if (actionsTop + actions.height > bottomLimit) {
			actionsTop = Math.max(EDGE_PX, anchor.top - GAP_PX - actions.height);
			reactionsTop = Math.max(EDGE_PX, actionsTop - reactionsGap);
		}
		reactionsAt = { left: alongside(reactions.width), top: reactionsTop };
		actionsAt = { left: alongside(actions.width), top: actionsTop };
		placed = true;
	}

	function focusables(): HTMLButtonElement[] {
		return [...(menu?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onclose();
			return;
		}
		const keys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
		if (!keys.includes(event.key)) return;
		event.preventDefault();
		const items = focusables();
		const current = items.indexOf(document.activeElement as HTMLButtonElement);
		const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight';
		let next = forward ? current + 1 : current - 1;
		if (event.key === 'Home') next = 0;
		if (event.key === 'End') next = items.length - 1;
		items.at((next + items.length) % items.length)?.focus();
	}

	function onPointerDown(event: PointerEvent) {
		if (menu && !menu.contains(event.target as Node)) onclose();
	}

	function pick(action: () => void) {
		return () => {
			action();
			onclose();
		};
	}

	onMount(() => {
		void tick().then(() => {
			place();
			if (isTypingTarget(document.activeElement)) return;
			focusables()[0]?.focus({ preventScroll: true });
		});
		const close = () => {
			onclose();
		};
		window.addEventListener('pointerdown', onPointerDown, true);
		window.addEventListener('resize', close);
		window.addEventListener('blur', close);
		return () => {
			window.removeEventListener('pointerdown', onPointerDown, true);
			window.removeEventListener('resize', close);
			window.removeEventListener('blur', close);
		};
	});
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="menu"
	class:still={prefersReducedMotion()}
	class:placed
	class:end={side === 'end'}
	bind:this={menu}
	onkeydown={onKeydown}
	onmousedown={(event) => {
		event.preventDefault();
	}}
	oncontextmenu={(event) => {
		event.preventDefault();
	}}
>
	{#if !failed}
		<div
			class="reactions"
			role="group"
			aria-label="React"
			bind:this={reactionsBar}
			style:left="{reactionsAt.left}px"
			style:top="{reactionsAt.top}px"
		>
			{#each REACTION_EMOJI as emoji, index (emoji)}
				<button
					type="button"
					class="emoji"
					class:on={reacted.includes(emoji)}
					style:animation-delay="{index * STAGGER_MS}ms"
					aria-pressed={reacted.includes(emoji)}
					aria-label="React with {emoji}"
					onclick={pick(() => {
						onreact(emoji);
					})}>{emoji}</button
				>
			{/each}
		</div>
	{/if}
	<div
		class="actions"
		role="menu"
		aria-label="Message actions"
		bind:this={actionsList}
		style:left="{actionsAt.left}px"
		style:top="{actionsAt.top}px"
	>
		{#if failed}
			<button type="button" role="menuitem" onclick={pick(onretry)}>
				<Icon name="arrow" size={18} /> Try again
			</button>
		{:else}
			<button type="button" role="menuitem" onclick={pick(onreply)}>
				<Icon name="chat" size={18} /> Reply
			</button>
		{/if}
		{#if copyable}
			<button type="button" role="menuitem" onclick={pick(oncopy)}>
				<Icon name="copy" size={18} /> Copy text
			</button>
		{/if}
		{#if mine}
			<button type="button" role="menuitem" class="danger" onclick={pick(ondelete)}>
				<Icon name="trash" size={18} /> Delete
			</button>
		{/if}
	</div>
</div>

<style>
	.menu {
		position: fixed;
		inset: 0;
		z-index: 70;
		pointer-events: none;
		visibility: hidden;
		-webkit-user-select: none;
		user-select: none;
		-webkit-touch-callout: none;
	}
	.menu.placed {
		visibility: visible;
	}
	.reactions,
	.actions {
		position: fixed;
		pointer-events: auto;
		transform-origin: top left;
	}
	.end .reactions,
	.end .actions {
		transform-origin: top right;
	}
	.placed .reactions {
		animation: rise-in 200ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.placed .actions {
		animation: menu-in 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.reactions {
		display: flex;
		gap: 2px;
		padding: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
	}
	.emoji {
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		font-size: 22px;
		line-height: 1;
		cursor: pointer;
		animation: emoji-in 220ms cubic-bezier(0.2, 0.8, 0.2, 1) backwards paused;
		transition:
			transform var(--bg-hover-time) var(--bg-hover-ease),
			background var(--bg-hover-time) var(--bg-hover-ease);
	}
	.placed .emoji {
		animation-play-state: running;
	}
	.emoji.on {
		background: var(--bg-sand);
	}
	.actions {
		--menu-radius: 16px;
		--menu-inset: 6px;
		display: flex;
		flex-direction: column;
		min-width: 200px;
		padding: var(--menu-inset);
		border-radius: var(--menu-radius);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
	}
	.actions button {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 12px;
		border: 0;
		border-radius: calc(var(--menu-radius) - var(--menu-inset));
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		text-align: left;
		cursor: pointer;
	}
	.actions button.danger {
		color: var(--bg-error);
	}
	.emoji:focus-visible,
	.actions button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	@media (hover: hover) {
		.emoji:hover {
			transform: scale(1.18);
		}
		.actions button:hover {
			background: var(--bg-sunken);
		}
	}
	.still .reactions,
	.still .actions,
	.still .emoji {
		animation: none;
	}
	@keyframes menu-in {
		from {
			opacity: 0;
			transform: scale(0.94);
		}
	}
	@keyframes rise-in {
		from {
			opacity: 0;
			transform: translateY(6px) scale(0.94);
		}
	}
	@keyframes emoji-in {
		from {
			opacity: 0;
			transform: translateY(6px) scale(0.7);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.reactions,
		.actions,
		.emoji {
			animation: none;
		}
		.emoji:hover {
			transform: none;
		}
	}
</style>
