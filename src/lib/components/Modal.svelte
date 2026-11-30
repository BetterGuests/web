<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';

	interface Props {
		open: boolean;
		title?: string;
		wide?: boolean;
		narrow?: boolean;
		small?: boolean;
		bare?: boolean;
		seamless?: boolean;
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
		small = false,
		bare = false,
		seamless = false,
		children,
		footer,
		canClose,
		onclose,
		onback
	}: Props = $props();

	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});

	function allowsClosing(): boolean {
		return canClose?.() ?? true;
	}

	function requestClose() {
		if (allowsClosing()) dialog?.close();
	}

	function handleClose() {
		if (open && !allowsClosing()) {
			dialog?.showModal();
			return;
		}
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
	class:seamless
	aria-label={title}
	onclose={handleClose}
	oncancel={handleCancel}
	onkeydown={handleKey}
	onclick={handleBackdrop}
>
	<div class="sheet">
		<header class="head">
			{#if onback}
				<button class="close" type="button" aria-label="Back" onclick={onback}>
					<Icon name="back" size={18} />
				</button>
			{/if}
			<button
				class="close"
				class:end={!!onback}
				type="button"
				aria-label="Close"
				onclick={requestClose}
			>
				<Icon name="close" size={18} />
			</button>
			{#if title && !bare}{#key title}<h2 class="serif title" class:small>{title}</h2>{/key}{/if}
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
	:global(body:has(dialog.modal[open])) {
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
		position: relative;
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		min-height: 64px;
		padding: 0 64px;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.modal.seamless .head {
		border-bottom: 0;
	}
	.head h2 {
		margin: 0;
		overflow: hidden;
		font-family: var(--bg-sans);
		font-size: 24px;
		font-weight: 500;
		letter-spacing: -0.06em;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.close {
		position: absolute;
		top: 50%;
		left: 16px;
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
		transform: translateY(-50%);
		user-select: none;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.close.end {
		right: 16px;
		left: auto;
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
		padding: 24px 28px 32px;
		overflow-y: auto;
		overscroll-behavior: contain;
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
		right: 0;
		z-index: 2;
		min-height: 0;
		padding: 0;
		border-bottom: 0;
	}
	.modal.bare .close {
		top: 16px;
		right: 16px;
		left: auto;
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
		transform: none;
	}
	.modal.bare .close:hover {
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border-hover);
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
	.title.small {
		font-size: 18px;
		line-height: 1.3;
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

	@media (max-width: 720px) {
		.modal:not(.narrow),
		.modal.wide,
		.modal.bare {
			width: 100%;
			height: 94dvh;
			max-height: none;
			margin: auto 0 0;
			border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
		}
		.modal.narrow {
			width: min(568px, calc(100% - 32px));
			height: fit-content;
			max-height: 94dvh;
			margin: auto;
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
		.modal:not(.narrow) {
			box-shadow:
				var(--bg-shadow-floating),
				0 48px 0 0 var(--bg-card);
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
</style>
