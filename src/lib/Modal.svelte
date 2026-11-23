<script>
	import Icon from '#lib/Icon.svelte';

	/** @type {{open: boolean, title?: string, wide?: boolean, narrow?: boolean, children: import('svelte').Snippet, onclose?: () => void, onback?: () => void}} */
	let {
		open = $bindable(false),
		title = '',
		wide = false,
		narrow = false,
		children,
		onclose,
		onback
	} = $props();

	/** @type {HTMLDialogElement | undefined} */
	let dialog = $state();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});

	function handleClose() {
		open = false;
		onclose?.();
	}

	/** @param {MouseEvent} event */
	function handleBackdrop(event) {
		if (event.target === dialog) dialog?.close();
	}
</script>

<dialog
	bind:this={dialog}
	class="modal"
	class:wide
	class:narrow
	aria-label={title}
	onclose={handleClose}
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
				onclick={() => dialog?.close()}
			>
				<Icon name="close" size={18} />
			</button>
			{#if title}{#key title}<h2 class="serif title">{title}</h2>{/key}{/if}
		</header>
		<div class="body">
			{@render children()}
		</div>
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
	.head h2 {
		margin: 0;
		overflow: hidden;
		font-family: var(--bg-serif);
		font-size: 24px;
		font-weight: 400;
		letter-spacing: -0.03em;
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

	@media (max-width: 720px) {
		.modal,
		.modal.wide {
			width: 100%;
			height: 94dvh;
			max-height: none;
			margin: auto 0 0;
			border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
		}
		.modal.narrow {
			width: min(568px, calc(100% - 32px));
			height: fit-content;
			max-height: calc(100dvh - 32px);
			margin: auto;
			border-radius: var(--bg-radius-card);
			box-shadow: var(--bg-shadow-floating);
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
		.modal {
			box-shadow:
				var(--bg-shadow-floating),
				0 48px 0 0 var(--bg-card);
		}
	}

	@media (prefers-reduced-motion: no-preference) and (max-width: 720px) {
		.modal {
			--dur: var(--motion-base);
			opacity: 1;
			transform: translateY(100%);
		}
		.modal[open] {
			--dur: var(--spring-sheet-time);
			--ease: var(--spring-sheet);
			transform: none;
		}
		@starting-style {
			.modal[open] {
				opacity: 1;
				transform: translateY(100%);
			}
		}
		.modal.narrow {
			--dur: var(--motion-fast);
			--ease: var(--ease-in);
			opacity: 0;
			transform: translateY(var(--motion-lift)) scale(var(--motion-scale-from));
		}
		.modal.narrow[open] {
			--dur: var(--motion-base);
			--ease: var(--ease-out);
			opacity: 1;
			transform: none;
		}
		@starting-style {
			.modal.narrow[open] {
				opacity: 0;
				transform: translateY(var(--motion-lift)) scale(var(--motion-scale-from));
			}
		}
	}
</style>
