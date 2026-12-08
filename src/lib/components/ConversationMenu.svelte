<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';

	const EDGE_PX = 12;

	interface Props {
		x: number;
		y: number;
		align?: 'start' | 'end';
		pinned: boolean;
		canDelete: boolean;
		onpin: () => void;
		ondelete: () => void;
		onclose: () => void;
	}

	let { x, y, align = 'start', pinned, canDelete, onpin, ondelete, onclose }: Props = $props();

	let menu = $state<HTMLDivElement>();
	let left = $state(0);
	let top = $state(0);
	let placed = $state(false);

	function place() {
		const box = menu?.getBoundingClientRect() ?? new DOMRect();
		const start = align === 'end' ? x - (menu?.offsetWidth ?? 0) : x;
		left = Math.min(Math.max(EDGE_PX, start), window.innerWidth - box.width - EDGE_PX);
		top = Math.min(Math.max(EDGE_PX, y), window.innerHeight - box.height - EDGE_PX);
		placed = true;
	}

	function items(): HTMLButtonElement[] {
		return [...(menu?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onclose();
			return;
		}
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		event.preventDefault();
		const list = items();
		const current = list.indexOf(document.activeElement as HTMLButtonElement);
		const next = event.key === 'ArrowDown' ? current + 1 : current - 1;
		list.at((next + list.length) % list.length)?.focus();
	}

	function pick(action: () => void) {
		return () => {
			onclose();
			action();
		};
	}

	onMount(() => {
		void tick().then(() => {
			place();
			items()[0]?.focus({ preventScroll: true });
		});
		const closeOutside = (event: PointerEvent) => {
			if (menu && !menu.contains(event.target as Node)) onclose();
		};
		const close = () => {
			onclose();
		};
		window.addEventListener('pointerdown', closeOutside, true);
		window.addEventListener('resize', close);
		window.addEventListener('blur', close);
		window.addEventListener('scroll', close, true);
		return () => {
			window.removeEventListener('pointerdown', closeOutside, true);
			window.removeEventListener('resize', close);
			window.removeEventListener('blur', close);
			window.removeEventListener('scroll', close, true);
		};
	});
</script>

<div
	class="menu"
	class:placed
	class:from-end={align === 'end'}
	class:still={prefersReducedMotion()}
	role="menu"
	aria-label="Conversation actions"
	tabindex="-1"
	bind:this={menu}
	style:left="{left}px"
	style:top="{top}px"
	onkeydown={onKeydown}
	oncontextmenu={(event) => {
		event.preventDefault();
	}}
>
	<button type="button" role="menuitem" onclick={pick(onpin)}>
		<Icon name="pin" size={18} />
		{pinned ? 'Unpin' : 'Pin to top'}
	</button>
	<button
		type="button"
		role="menuitem"
		class="danger"
		disabled={!canDelete}
		onclick={pick(ondelete)}
	>
		<Icon name="trash" size={18} />
		<span class="label">
			Delete
			{#if !canDelete}<span class="why">After the stay is over</span>{/if}
		</span>
	</button>
</div>

<style>
	.menu {
		--menu-radius: 16px;
		--menu-inset: 6px;
		position: fixed;
		z-index: 70;
		display: flex;
		flex-direction: column;
		min-width: 200px;
		padding: var(--menu-inset);
		border-radius: var(--menu-radius);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-ink);
		visibility: hidden;
		transform-origin: top left;
	}
	.menu.from-end {
		transform-origin: top right;
	}
	.menu.placed {
		visibility: visible;
		animation: menu-in 160ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.menu.still.placed {
		animation: none;
	}
	.menu:focus {
		outline: none;
	}
	button {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 12px;
		border: 0;
		border-radius: calc(var(--menu-radius) - var(--menu-inset));
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 15px;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	button:hover:not(:disabled),
	button:focus-visible {
		background: color-mix(in srgb, var(--bg-ink) 10%, transparent);
		outline: none;
	}
	.danger {
		color: var(--bg-error);
	}
	.danger:hover:not(:disabled),
	.danger:focus-visible {
		background: color-mix(in srgb, var(--bg-error) 14%, transparent);
	}
	button:disabled {
		color: var(--bg-ink-2);
		cursor: default;
	}
	.label {
		display: flex;
		flex-direction: column;
	}
	.why {
		color: var(--bg-ink-2);
		font-size: 12px;
	}
	@keyframes menu-in {
		from {
			opacity: 0;
			transform: scale(0.94);
		}
	}
</style>
