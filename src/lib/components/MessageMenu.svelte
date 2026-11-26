<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { REACTION_EMOJI } from '#lib/api/messages.ts';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';

	const EDGE_PX = 12;
	const STAGGER_MS = 22;

	interface Props {
		x: number;
		y: number;
		mine: boolean;
		failed: boolean;
		reacted: readonly string[];
		onreact: (emoji: string) => void;
		onreply: () => void;
		oncopy: () => void;
		ondelete: () => void;
		onretry: () => void;
		onclose: () => void;
	}

	let { x, y, mine, failed, reacted, onreact, onreply, oncopy, ondelete, onretry, onclose }: Props =
		$props();

	let menu = $state<HTMLDivElement>();
	let left = $state(0);
	let top = $state(0);
	let origin = $state('top left');

	function place() {
		if (!menu) return;
		const { width, height } = menu.getBoundingClientRect();
		const flipX = x + width + EDGE_PX > window.innerWidth;
		const flipY = y + height + EDGE_PX > window.innerHeight;
		left = Math.max(EDGE_PX, flipX ? x - width : x);
		top = Math.max(EDGE_PX, flipY ? y - height : y);
		origin = `${flipY ? 'bottom' : 'top'} ${flipX ? 'right' : 'left'}`;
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
	bind:this={menu}
	style:left="{left}px"
	style:top="{top}px"
	style:transform-origin={origin}
	onkeydown={onKeydown}
	oncontextmenu={(event) => {
		event.preventDefault();
	}}
>
	{#if !failed}
		<div class="reactions" role="group" aria-label="React">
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
	<div class="actions" role="menu" aria-label="Message actions">
		{#if failed}
			<button type="button" role="menuitem" onclick={pick(onretry)}>
				<Icon name="arrow" size={18} /> Try again
			</button>
		{:else}
			<button type="button" role="menuitem" onclick={pick(onreply)}>
				<Icon name="chat" size={18} /> Reply
			</button>
		{/if}
		<button type="button" role="menuitem" onclick={pick(oncopy)}>
			<Icon name="share" size={18} /> Copy text
		</button>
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
		z-index: 70;
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 220px;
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
		animation: emoji-in 220ms cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
		transition:
			transform var(--bg-hover-time) var(--bg-hover-ease),
			background var(--bg-hover-time) var(--bg-hover-ease);
	}
	.emoji.on {
		background: var(--bg-sand);
	}
	.actions {
		display: flex;
		flex-direction: column;
		padding: 6px;
		border-radius: 18px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
	}
	.actions button {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 12px;
		border: 0;
		border-radius: 12px;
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
	.still,
	.still .emoji {
		animation: none;
	}
	@keyframes menu-in {
		from {
			opacity: 0;
			transform: scale(0.94);
		}
	}
	@keyframes emoji-in {
		from {
			opacity: 0;
			transform: translateY(6px) scale(0.7);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.menu,
		.emoji {
			animation: none;
		}
		.emoji:hover {
			transform: none;
		}
	}
</style>
