<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		clampSheetTop,
		sheetTops,
		stageAfterSwipe,
		type SheetStage
	} from '#lib/ui/bottomSheet.ts';
	import { pullsSheetDown } from '#lib/ui/pullSheet.ts';
	import { dependOn } from '#lib/ui/dependOn.ts';

	interface Props {
		stage?: SheetStage;
		tops?: Record<SheetStage, number>;
		label: string;
		title: string;
		largeTitle?: boolean;
		fullTop: number;
		bottomInset?: number;
		peekHeight?: number;
		children: Snippet;
	}

	const DRAG_START_DISTANCE = 6;

	let {
		stage = $bindable('half'),
		tops = $bindable(),
		label,
		title,
		largeTitle = false,
		fullTop,
		bottomInset = 0,
		peekHeight = 84,
		children
	}: Props = $props();

	let liveHeight = $state(800);
	let frozenHeight = $state<number | null>(null);
	let snapping = $state(false);
	let dragTop = $state<number | null>(null);
	let sheetEl = $state<HTMLElement>();
	let bodyEl = $state<HTMLElement>();
	let pressed = false;
	let dragStartY = 0;
	let dragStartTop = 0;

	const viewportHeight = $derived(frozenHeight ?? liveHeight);
	const stageTops = $derived(sheetTops({ viewportHeight, fullTop, bottomInset, peekHeight }));
	const top = $derived(dragTop ?? stageTops[stage]);
	const offset = $derived(Math.max(0, top - fullTop));
	const peeking = $derived(stage === 'peek');

	$effect(() => {
		tops = stageTops;
	});

	$effect(() => {
		dependOn(liveHeight, fullTop, bottomInset);
		snapping = true;
		const frame = requestAnimationFrame(() => {
			requestAnimationFrame(() => {
				snapping = false;
			});
		});
		return () => {
			cancelAnimationFrame(frame);
		};
	});

	function holdBodyForPull(body: HTMLElement) {
		let startX = 0;
		let startY = 0;
		const start = (event: TouchEvent) => {
			startX = event.touches[0]?.clientX ?? 0;
			startY = event.touches[0]?.clientY ?? 0;
		};
		const move = (event: TouchEvent) => {
			const touch = event.touches[0];
			if (!touch || stage !== 'full' || !event.cancelable) return;
			const deltaX = touch.clientX - startX;
			const deltaY = touch.clientY - startY;
			if (dragTop !== null || pullsSheetDown(deltaX, deltaY, body.scrollTop)) {
				event.preventDefault();
			}
		};
		body.addEventListener('touchstart', start, { passive: true });
		body.addEventListener('touchmove', move, { passive: false });
		return () => {
			body.removeEventListener('touchstart', start);
			body.removeEventListener('touchmove', move);
		};
	}

	function setStage(next: SheetStage) {
		if (next !== 'full') bodyEl?.scrollTo({ top: 0 });
		stage = next;
	}

	function onPointerDown(event: PointerEvent) {
		if (!event.isPrimary || event.button !== 0) return;
		pressed = true;
		frozenHeight = liveHeight;
		dragStartY = event.clientY;
		dragStartTop = top;
	}

	function onPointerMove(event: PointerEvent) {
		if (!pressed) return;
		const delta = event.clientY - dragStartY;
		if (dragTop === null) {
			if (Math.abs(delta) < DRAG_START_DISTANCE) return;
			const inHeader = event.target instanceof Element && !!event.target.closest('.head');
			const listAtTop = (bodyEl?.scrollTop ?? 0) <= 0;
			if (!(inHeader || stage !== 'full' || (delta > 0 && listAtTop))) return;
			dragTop = top;
			sheetEl?.setPointerCapture(event.pointerId);
		}
		dragTop = clampSheetTop(dragStartTop + delta, stageTops);
	}

	function onPointerUp(event: PointerEvent) {
		if (!pressed) return;
		pressed = false;
		if (dragTop !== null) {
			setStage(stageAfterSwipe(stage, event.clientY - dragStartY));
			dragTop = null;
		}
		frozenHeight = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && stage === 'full') setStage('half');
	}

	function toggleFromHead() {
		setStage(stage === 'half' ? 'full' : 'half');
	}
</script>

<svelte:window
	bind:innerHeight={liveHeight}
	onpointermove={onPointerMove}
	onpointerup={onPointerUp}
	onpointercancel={onPointerUp}
	onkeydown={onKeydown}
/>

<section
	class="sheet"
	class:dragging={dragTop !== null}
	class:full={stage === 'full'}
	class:snapping
	aria-label={label}
	bind:this={sheetEl}
	onpointerdown={onPointerDown}
	ondragstart={(event) => {
		event.preventDefault();
	}}
	style:--sheet-full="{fullTop}px"
	style:--sheet-offset="{offset}px"
	style:--sheet-inset="{bottomInset}px"
>
	<div class="head">
		<span class="grab" aria-hidden="true"></span>
		<span class="title" class:large={largeTitle} aria-live="polite">{title}</span>
		<button
			type="button"
			class="head-action"
			aria-label={peeking ? `Show ${label}` : stage === 'half' ? `Expand ${label}` : `Show map`}
			onclick={toggleFromHead}
		></button>
	</div>
	<div class="body" {@attach holdBodyForPull} bind:this={bodyEl} inert={peeking}>
		{@render children()}
	</div>
</section>

<style>
	/* Not inherited: dragging rewrites this on every pointer move, and an inherited
	   custom property would restyle the whole list inside the sheet each time. */
	@property --sheet-offset {
		syntax: '*';
		inherits: false;
	}

	.sheet {
		position: fixed;
		top: var(--sheet-full);
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 30;
		display: flex;
		flex-direction: column;
		border-radius: 28px 28px 0 0;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		translate: 0 var(--sheet-offset);
		transition: translate 320ms var(--bg-card-ease);
		will-change: translate;
	}
	.sheet.dragging,
	.sheet.snapping {
		transition: none;
	}
	.sheet:not(.full) {
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.sheet :global(img),
	.sheet :global(a) {
		-webkit-user-drag: none;
	}
	.head {
		position: relative;
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding: 10px 16px 12px;
		cursor: grab;
		touch-action: none;
	}
	.sheet.dragging .head {
		cursor: grabbing;
	}
	.grab {
		width: 40px;
		height: 4px;
		border-radius: 2px;
		background: var(--bg-hairline);
	}
	.title {
		font-size: 15px;
		font-weight: 600;
		line-height: 1.2;
	}
	.title.large {
		font-size: 28px;
		letter-spacing: -0.02em;
	}
	.head-action {
		position: absolute;
		inset: 0;
		padding: 0;
		border: 0;
		border-radius: 28px 28px 0 0;
		background: transparent;
		cursor: inherit;
	}
	.head-action:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.body {
		--bg-card: var(--bg-sheet-card);
		--bg-sunken: var(--bg-sheet-well);
		flex: 1 1 auto;
		min-height: 0;
		padding: 0 var(--bg-page-x) calc(var(--sheet-inset) + 16px + env(safe-area-inset-bottom));
		overflow-y: hidden;
		overscroll-behavior: contain;
		-webkit-overflow-scrolling: touch;
	}
	.sheet.full .body {
		overflow-y: auto;
		touch-action: pan-y;
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet {
			transition: none;
		}
	}
</style>
