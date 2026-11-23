<script>
	/**
	 * @typedef {'primary' | 'secondary' | 'accent' | 'ghost'} Variant
	 * @typedef {'lg' | 'md' | 'sm'} Size
	 * @typedef {Object} Props
	 * @property {Variant} [variant]
	 * @property {Size} [size]
	 * @property {boolean} [loading]
	 * @property {boolean} [disabled]
	 * @property {boolean} [fullWidth]
	 * @property {string} [href]
	 * @property {'button' | 'submit' | 'reset'} [type]
	 * @property {import('svelte').Snippet} [children]
	 * @property {import('svelte').Snippet} [leading]
	 * @property {import('svelte').Snippet} [trailing]
	 * @property {(event: MouseEvent) => void} [onclick]
	 * @property {(event: PointerEvent) => void} [onpointerenter]
	 */

	/** @type {Props & Record<string, unknown>} */
	let {
		variant = 'primary',
		size = 'lg',
		loading = false,
		disabled = false,
		fullWidth = false,
		href,
		type = 'button',
		children,
		leading,
		trailing,
		onclick,
		onpointerenter,
		...rest
	} = $props();

	const inactive = $derived(disabled || loading);

	let nudging = $state(false);

	/** @param {PointerEvent} event */
	function handlePointerEnter(event) {
		onpointerenter?.(event);
		if (!inactive && event.pointerType === 'mouse') nudging = true;
	}

	/** @param {MouseEvent} event */
	function handleClick(event) {
		if (inactive) {
			event.preventDefault();
			return;
		}
		onclick?.(event);
	}
</script>

{#snippet content()}
	{#if loading}
		<span class="spinner" aria-hidden="true"></span>
	{:else if leading}
		<span class="icon lead" class:nudge={nudging} onanimationend={() => (nudging = false)}
			>{@render leading()}</span
		>
	{/if}
	{#if children}<span class="label">{@render children()}</span>{/if}
	{#if trailing && !loading}
		<span class="icon trail" class:nudge={nudging} onanimationend={() => (nudging = false)}
			>{@render trailing()}</span
		>
	{/if}
{/snippet}

{#if href}
	<a
		{...rest}
		href={inactive ? undefined : href}
		class="bg-button {variant} {size}"
		class:full={fullWidth}
		aria-disabled={inactive || undefined}
		aria-busy={loading || undefined}
		onclick={handleClick}
		onpointerenter={handlePointerEnter}
	>
		{@render content()}
	</a>
{:else}
	<button
		{...rest}
		{type}
		class="bg-button {variant} {size}"
		class:full={fullWidth}
		{disabled}
		aria-disabled={loading || undefined}
		aria-busy={loading || undefined}
		onclick={handleClick}
		onpointerenter={handlePointerEnter}
	>
		{@render content()}
	</button>
{/if}

<style>
	.bg-button {
		--h: 56px;
		--px: 26px;
		--fs: 16px;

		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--bg-space-icon);
		box-sizing: border-box;
		height: var(--h);
		margin: 0;
		padding: 0 var(--px);
		border: 0;
		border-radius: var(--bg-radius-pill);
		font-family: var(--bg-sans);
		font-size: var(--fs);
		font-weight: 500;
		line-height: 1;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
		-webkit-tap-highlight-color: transparent;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			box-shadow var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}

	.md {
		--h: 48px;
		--px: 20px;
		--fs: 15px;
	}
	.sm {
		--h: 36px;
		--px: 14px;
		--fs: 13px;
	}

	.primary {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.secondary {
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
	}
	.accent {
		background: var(--bg-accent);
		color: var(--bg-on-accent);
		font-weight: 600;
	}
	.ghost {
		background: transparent;
		color: var(--bg-ink);
		text-decoration: underline;
		text-underline-offset: 4px;
		text-decoration-thickness: 1px;
	}

	.full {
		display: flex;
		width: 100%;
	}

	@media (hover: hover) {
		.primary:not(:disabled):not([aria-disabled]):hover {
			background: var(--bg-primary-hover);
		}
		.secondary:not(:disabled):not([aria-disabled]):hover {
			box-shadow: inset 0 0 0 1px var(--bg-secondary-border-hover);
		}
		.accent:not(:disabled):not([aria-disabled]):hover {
			background: var(--bg-accent-hover);
		}
		.ghost:not(:disabled):not([aria-disabled]):hover {
			color: var(--bg-ink-2);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.bg-button {
			transition:
				background-color var(--bg-hover-time) var(--bg-hover-ease),
				box-shadow var(--bg-hover-time) var(--bg-hover-ease),
				color var(--bg-hover-time) var(--bg-hover-ease),
				scale var(--bg-hover-time) var(--bg-hover-ease);
		}
		.bg-button:not(:disabled):not([aria-disabled]):active {
			scale: var(--motion-press-scale);
			transition-duration: var(--motion-press);
		}
		.icon.lead.nudge {
			animation: nudge-tilt 320ms var(--bg-card-ease);
		}
		.icon.trail.nudge {
			animation: nudge-across 320ms var(--bg-card-ease);
		}
	}
	@keyframes nudge-tilt {
		45% {
			rotate: -10deg;
		}
	}
	@keyframes nudge-across {
		45% {
			translate: 3px 0;
		}
	}

	.bg-button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.bg-button:disabled,
	.bg-button[aria-disabled] {
		cursor: default;
	}
	.bg-button:disabled {
		opacity: 0.35;
	}

	.icon {
		display: inline-flex;
		width: 20px;
		height: 20px;
	}
	.icon :global(svg) {
		width: 100%;
		height: 100%;
		stroke-width: 1.5;
	}

	.spinner {
		width: 1em;
		height: 1em;
		border: 1.5px solid currentColor;
		border-right-color: transparent;
		border-radius: 50%;
		animation: spin 700ms linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.spinner {
			animation-duration: 1.6s;
		}
	}
</style>
