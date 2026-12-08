<script lang="ts">
	import { watchKeyboardInset } from '#lib/ui/keyboardInset.ts';
	import { showDialog } from '#lib/ui/showDialog.ts';
	import { originFrame } from '#lib/ui/originFlight.ts';
	import CloseButton from '#lib/brand/components/CloseButton.svelte';
	import { tick, untrack, type Snippet } from 'svelte';
	import { cssMs, prefersReducedMotion } from '#lib/ui/motion.ts';
	import Icon from '#lib/components/Icon.svelte';

	interface Props {
		open: boolean;
		title?: string;
		wide?: boolean;
		narrow?: boolean;
		bare?: boolean;
		sheet?: boolean;
		compact?: boolean;
		confirm?: boolean;
		even?: boolean;
		hug?: boolean;
		origin?: () => HTMLElement | undefined;
		backReplacesClose?: boolean;
		children: Snippet;
		footer?: Snippet;
		canClose?: () => boolean;
		onclose?: () => void;
		onback?: () => void;
	}

	let {
		open = $bindable(false),
		title = '',
		wide = false,
		narrow = false,
		bare = false,
		sheet = false,
		compact = false,
		confirm = false,
		even = false,
		hug = false,
		origin,
		backReplacesClose = false,
		children,
		footer,
		canClose,
		onclose,
		onback
	}: Props = $props();

	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			showDialog(dialog);
			flyOrigin(dialog, 'normal');
		}
		if (!open && dialog.open) dialog.close();
	});

	const FLIGHT_OPEN_MS = 420;
	const FLIGHT_CLOSE_MS = 320;
	const FLIGHT_FALLBACK_RADIUS = 24;

	function flyOrigin(target: HTMLDialogElement, direction: 'normal' | 'reverse') {
		const source = untrack(() => origin?.());
		if (!source?.isConnected || prefersReducedMotion()) return;
		const radius =
			Number.parseFloat(getComputedStyle(target).borderTopLeftRadius) || FLIGHT_FALLBACK_RADIUS;
		const box = {
			left: target.offsetLeft,
			top: target.offsetTop,
			width: target.offsetWidth,
			height: target.offsetHeight
		};
		if (!box.width) return;
		target.animate(
			[
				originFrame(source.getBoundingClientRect(), box, radius),
				{ translate: '0 0', clipPath: `inset(0px 0px round ${radius}px)` }
			],
			{
				duration: direction === 'normal' ? FLIGHT_OPEN_MS : FLIGHT_CLOSE_MS,
				easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
				direction
			}
		);
	}

	$effect(() => {
		const target = dialog;
		if (!target || !open || !compact) return;
		const stop = watchKeyboardInset((inset) => {
			target.style.setProperty('--keyboard-inset', `${inset}px`);
		});
		return () => {
			stop();
			target.style.removeProperty('--keyboard-inset');
		};
	});

	let wasHugging: boolean | undefined;

	$effect.pre(() => {
		const changed = wasHugging !== undefined && wasHugging !== hug;
		wasHugging = hug;
		if (changed && dialog?.open) void glideFrom(dialog, dialog.offsetHeight);
	});

	async function glideFrom(target: HTMLDialogElement, from: number) {
		await tick();
		const to = target.offsetHeight;
		if (!target.open || from === to || prefersReducedMotion()) return;
		target.animate([{ height: `${from}px` }, { height: `${to}px` }], {
			duration: cssMs('--spring-sheet-time', 400),
			easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)'
		});
	}

	const PULL_TO_CLOSE = 96;
	let pullStart: number | null = null;
	let pulled = 0;

	$effect(() => {
		if (open) dialog?.style.removeProperty('translate');
	});

	function startPull(event: PointerEvent) {
		if (narrow || !(event.currentTarget instanceof HTMLElement)) return;
		if (event.target instanceof Element && event.target.closest('button')) return;
		pullStart = event.clientY;
		pulled = 0;
		event.currentTarget.setPointerCapture(event.pointerId);
	}

	function movePull(event: PointerEvent) {
		if (pullStart === null || !dialog) return;
		pulled = Math.max(0, event.clientY - pullStart);
		dialog.style.translate = `0 ${pulled}px`;
	}

	function endPull() {
		if (pullStart === null || !dialog) return;
		pullStart = null;
		if (pulled > PULL_TO_CLOSE && allowsClosing()) {
			dialog.close();
			return;
		}
		dialog.animate([{ translate: `0 ${pulled}px` }, { translate: '0 0' }], {
			duration: 200,
			easing: 'ease-out'
		});
		dialog.style.removeProperty('translate');
	}

	function allowsClosing(): boolean {
		return canClose?.() ?? true;
	}

	function requestClose() {
		if (allowsClosing()) dialog?.close();
	}

	function handleClose() {
		if (open && !allowsClosing()) {
			if (dialog) showDialog(dialog);
			return;
		}
		if (dialog) flyOrigin(dialog, 'reverse');
		open = false;
		onclose?.();
	}

	function handleCancel(event: Event) {
		if (!allowsClosing()) event.preventDefault();
	}

	function handleKey(event: KeyboardEvent) {
		if (!canClose || event.key !== 'Escape' || event.defaultPrevented) return;
		event.preventDefault();
		requestClose();
	}

	function handleBackdrop(event: MouseEvent) {
		if (event.target === dialog) requestClose();
	}
</script>

<dialog
	bind:this={dialog}
	class="modal"
	class:wide
	class:narrow
	class:bare
	class:tall={sheet}
	class:compact
	class:confirm
	class:even
	class:hug
	class:flies={!!origin}
	class:grab={!narrow}
	class:solo-back={backReplacesClose && !!onback}
	aria-label={title}
	onclose={handleClose}
	oncancel={handleCancel}
	onkeydown={handleKey}
	onclick={handleBackdrop}
>
	<div class="sheet">
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<header
			class="head"
			class:backed={!!onback}
			onpointerdown={startPull}
			onpointermove={movePull}
			onpointerup={endPull}
			onpointercancel={endPull}
		>
			{#if !narrow}<span class="grabber" aria-hidden="true"></span>{/if}
			{#if !compact && !(backReplacesClose && onback)}
				<div class="dismiss">
					<CloseButton tone={confirm ? 'bare' : 'solid'} onclick={requestClose} />
				</div>
			{/if}
			{#if onback}
				<button class="back" type="button" aria-label="Back" onclick={onback}>
					<Icon name="back" size={18} />
				</button>
			{/if}
			{#if title && !bare}{#key title}<h2 class="serif title">{title}</h2>{/key}{/if}
		</header>
		<div class="body">
			{@render children()}
		</div>
		{#if footer}
			<footer class="foot">{@render footer()}</footer>
		{/if}
	</div>
</dialog>

<style>
	/* On html, not body: html has its own overflow-x, so a lock on body never reaches the page. */
	:global(html:has(dialog.modal[open])) {
		overflow: hidden;
	}

	.modal {
		position: fixed;
		inset: 0;
		box-sizing: border-box;
		width: min(640px, calc(100% - 32px));
		max-width: none;
		height: fit-content;
		max-height: min(86vh, 860px);
		margin: auto;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: var(--bg-shadow-floating);
	}
	.modal.wide {
		width: min(1040px, calc(100% - 32px));
		max-height: 92vh;
	}
	@supports (height: 1dvh) {
		.modal {
			max-height: min(86dvh, 860px);
		}
		.modal.wide {
			max-height: 92dvh;
		}
	}
	.modal.narrow {
		width: min(568px, calc(100% - 32px));
	}
	.modal.bare {
		width: min(920px, calc(100% - 32px));
	}
	.modal::backdrop {
		background: rgba(21, 18, 15, 0.55);
	}

	.sheet {
		display: flex;
		flex-direction: column;
		max-height: inherit;
	}
	.head {
		--head-side: 44px;
		display: grid;
		flex: 0 0 auto;
		grid-template-columns: var(--head-side) minmax(0, 1fr) var(--head-side);
		grid-auto-rows: minmax(44px, auto);
		align-items: center;
		column-gap: 8px;
		padding: 12px;
	}
	.head.backed {
		--head-side: 92px;
	}
	.head h2 {
		grid-area: 1 / 2;
		justify-self: center;
		max-width: 100%;
		margin: 0;
		overflow: hidden;
		font-family: var(--bg-sans);
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 16px;
		font-weight: 500;
		line-height: 1.3;
		letter-spacing: -0.03em;
	}
	.dismiss {
		grid-area: 1 / 1;
		justify-self: start;
	}
	.back {
		grid-area: 1 / 1;
		justify-self: start;
		margin-left: 48px;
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
		user-select: none;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.modal.solo-back .head.backed {
		--head-side: 44px;
	}
	.modal.solo-back .back {
		margin-left: 0;
	}
	.back:hover {
		background: var(--bg-sunken);
	}
	.back:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.body {
		flex: 1 1 auto;
		padding: 24px 28px 32px;
		overflow: hidden auto;
		overscroll-behavior: none;
	}
	.foot {
		flex: 0 0 auto;
		padding: 12px 28px;
		padding-bottom: max(12px, env(safe-area-inset-bottom));
		border-top: 1px solid var(--bg-hairline);
	}
	.modal.bare .head {
		position: absolute;
		top: 0;
		left: 0;
		z-index: 2;
		display: flex;
		padding: 16px;
	}
	.modal.bare .body {
		display: flex;
		flex-direction: column;
		padding: 0;
		overflow: hidden;
	}

	.modal {
		--dur: var(--motion-fast);
		--ease: var(--ease-in);
		opacity: 0;
		transition:
			opacity var(--dur) var(--ease),
			transform var(--dur) var(--ease),
			overlay var(--dur) allow-discrete,
			display var(--dur) allow-discrete;
	}
	.modal[open] {
		--dur: var(--motion-base);
		--ease: var(--ease-out);
		opacity: 1;
	}
	@starting-style {
		.modal[open] {
			opacity: 0;
		}
	}
	.modal::backdrop {
		opacity: 0;
		transition:
			opacity var(--motion-fast) var(--ease-in),
			overlay var(--motion-fast) allow-discrete,
			display var(--motion-fast) allow-discrete;
	}
	.modal[open]::backdrop {
		opacity: 1;
		transition:
			opacity var(--motion-base) var(--ease-out),
			overlay var(--motion-base) allow-discrete,
			display var(--motion-base) allow-discrete;
	}
	@starting-style {
		.modal[open]::backdrop {
			opacity: 0;
		}
	}
	.title {
		animation: bg-fade-in var(--motion-fast) var(--ease-out);
	}

	@media (prefers-reduced-motion: no-preference) {
		.modal {
			transform: translateY(var(--motion-lift)) scale(var(--motion-scale-from));
		}
		.modal[open] {
			transform: none;
		}
		@starting-style {
			.modal[open] {
				transform: translateY(var(--motion-lift)) scale(var(--motion-scale-from));
			}
		}
	}

	.modal.tall {
		width: min(568px, calc(100% - 32px));
		height: min(86vh, 860px);
	}
	@supports (height: 1dvh) {
		.modal.tall {
			height: min(86dvh, 860px);
		}
	}
	.modal.tall .sheet {
		height: 100%;
	}
	.modal.tall .head {
		--head-side: 44px;
	}
	.modal.tall .dismiss {
		grid-column: 3;
		justify-self: end;
	}
	.modal.tall .back {
		margin-left: 0;
	}

	.modal.tall.compact {
		height: 360px;
		max-height: calc(100dvh - var(--keyboard-inset, 0px) - 8px);
	}
	@media (prefers-reduced-motion: no-preference) {
		.modal.tall.compact {
			transition-property: opacity, transform, overlay, display, height;
		}
	}

	@media (prefers-reduced-motion: no-preference) and (min-width: 721px) {
		.modal.tall {
			opacity: 1;
			transform: translateY(100vh);
		}
		.modal.tall[open] {
			--dur: var(--spring-sheet-time);
			--ease: var(--spring-sheet);
			transform: none;
		}
		@starting-style {
			.modal.tall[open] {
				opacity: 1;
				transform: translateY(100vh);
			}
		}
	}

	@media (max-width: 720px) {
		.modal:not(.narrow),
		.modal.wide,
		.modal.bare,
		.modal.tall {
			width: 100%;
			height: 94dvh;
			max-height: none;
			margin: auto 0 0;
			border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
		}
		.modal.hug:not(.narrow) {
			height: fit-content;
			max-height: 94dvh;
		}
		.modal.narrow {
			width: min(568px, calc(100% - 32px));
			height: fit-content;
			max-height: 94dvh;
			margin: auto;
		}
		:global(html:has(dialog.modal.compact[open])),
		:global(html:has(dialog.modal.compact[open]) body) {
			background-color: var(--bg-card);
		}
		.modal.tall.compact {
			height: calc(360px + var(--keyboard-inset, 0px));
			max-height: calc(100dvh - 8px);
			padding-bottom: var(--keyboard-inset, 0px);
		}
		.sheet {
			height: 100%;
		}
		.modal.narrow .sheet {
			height: auto;
		}
		.body {
			padding: 20px 16px 32px;
		}
		.foot {
			padding-inline: 16px;
		}
		.modal:not(.narrow, .even, .bare) .sheet:not(:has(> .foot)) .body {
			padding-bottom: calc(32px + env(safe-area-inset-bottom));
		}
		.modal:not(.narrow) {
			box-shadow:
				var(--bg-shadow-floating),
				0 50vh 0 0 var(--bg-card);
		}
	}

	:global(:root[data-keyboard-open]) .modal:not(.compact) {
		top: var(--viewport-top);
		bottom: calc(100% - var(--viewport-top) - var(--viewport-height));
		max-height: var(--viewport-height);
	}
	:global(:root[data-keyboard-open]) .modal:not(.compact, .narrow) {
		height: var(--viewport-height);
	}

	.modal.narrow.confirm {
		width: min(440px, calc(100% - 32px));
	}
	.confirm .head {
		grid-template-columns: minmax(0, 1fr) var(--head-side);
		align-items: start;
		padding: 16px 16px 0 24px;
	}
	.confirm .head h2 {
		grid-area: 1 / 1;
		justify-self: start;
		padding-top: 8px;
		font-size: 22px;
		font-weight: 600;
		white-space: normal;
		overflow-wrap: anywhere;
	}
	.confirm .dismiss {
		grid-area: 1 / 2;
	}
	.modal.confirm .body {
		padding: 12px 24px 20px;
	}
	.modal.even .body {
		padding: 0 12px 12px;
	}

	.grabber {
		display: none;
	}
	@media (max-width: 720px) {
		.modal.grab .head {
			position: relative;
			padding-top: 20px;
			touch-action: none;
		}
		.grabber {
			position: absolute;
			top: 8px;
			left: 50%;
			display: block;
			width: 36px;
			height: 5px;
			border-radius: var(--bg-radius-pill);
			background: var(--bg-clear);
			translate: -50% 0;
		}
	}

	@media (prefers-reduced-motion: no-preference) and (max-width: 720px) {
		.modal:not(.narrow) {
			--dur: var(--motion-base);
			opacity: 1;
			transform: translateY(100%);
		}
		.modal[open]:not(.narrow) {
			--dur: var(--spring-sheet-time);
			--ease: var(--spring-sheet);
			transform: none;
		}
		@starting-style {
			.modal[open]:not(.narrow) {
				opacity: 1;
				transform: translateY(100%);
			}
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.modal.flies.flies,
		.modal.flies.flies[open] {
			transform: none;
		}
		.modal.flies.flies:not([open]) {
			--dur: 320ms;
		}
		@starting-style {
			.modal.flies.flies[open] {
				opacity: 0;
				transform: none;
			}
		}
	}
</style>
