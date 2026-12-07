<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	interface Props extends Omit<
		HTMLAttributes<HTMLElement>,
		'children' | 'onclick' | 'onpointerenter'
	> {
		variant?:
			| 'primary'
			| 'secondary'
			| 'accent'
			| 'ghost'
			| 'link'
			| 'leather'
			| 'danger'
			| 'dangerSoft'
			| 'deny'
			| 'dark'
			| 'approve';
		size?: 'lg' | 'md' | 'sm';
		loading?: boolean;
		disabled?: boolean;
		fullWidth?: boolean;
		href?: string;
		type?: 'button' | 'submit' | 'reset';
		form?: string;
		children?: Snippet;
		leading?: Snippet;
		trailing?: Snippet;
		onclick?: (event: MouseEvent) => void;
		onpointerenter?: (event: PointerEvent) => void;
	}

	let {
		variant = 'primary',
		size = 'lg',
		loading = false,
		disabled = false,
		fullWidth = false,
		href,
		type = 'button',
		class: extraClass = '',
		children,
		leading,
		trailing,
		onclick,
		onpointerenter,
		...rest
	}: Props = $props();

	const inactive = $derived(disabled || loading);
	const leathered = $derived(['primary', 'accent', 'leather', 'approve'].includes(variant));

	let nudging = $state(false);

	function handlePointerEnter(event: PointerEvent) {
		onpointerenter?.(event);
		if (!inactive && event.pointerType === 'mouse') nudging = true;
	}

	function handleClick(event: MouseEvent) {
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
	<!-- eslint-disable svelte/no-navigation-without-resolve -->
	<a
		{...rest}
		href={inactive ? undefined : href.startsWith('/') ? resolve(href) : href}
		class="bg-button {variant} {size} {extraClass}"
		class:leather={leathered}
		class:full={fullWidth}
		aria-disabled={inactive || undefined}
		aria-busy={loading || undefined}
		onclick={handleClick}
		onpointerenter={handlePointerEnter}
	>
		{@render content()}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else}
	<button
		{...rest}
		{type}
		class="bg-button {variant} {size} {extraClass}"
		class:leather={leathered}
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
		line-height: normal;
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

	.bg-button :global(svg) {
		width: 1lh;
		height: 1lh;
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

	.secondary {
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
	}
	.accent {
		font-weight: 600;
	}
	.bg-button.leather {
		border: 1px solid rgba(255, 214, 186, 0.28);
		transition:
			box-shadow var(--leather-time) ease-in-out,
			outline-color var(--leather-time) ease-in-out,
			scale var(--bg-hover-time) var(--bg-hover-ease);
	}
	.bg-button.leather.approve {
		border-color: rgba(240, 208, 120, 0.3);
		background: radial-gradient(120% 160% at 30% 0%, #3a96ee 0%, #0071e3 55%, #005bb8 100%);
		--leather-gleam: rgba(205, 230, 255, 0.22);
		--leather-edge-shade: rgba(0, 32, 72, 0.3);
	}
	@media (hover: hover) {
		.bg-button.leather.approve:not(:disabled):not([aria-disabled]):hover {
			--leather-veil: rgba(0, 24, 64, 0.24);
		}
	}
	.bg-button.leather.approve:not(:focus-visible) {
		outline-color: #f0cd70;
	}
	.bg-button.leather.approve::before {
		background-image: url('/felt-grain.png');
		background-size: 96px 96px;
		opacity: 0.4;
	}
	.danger {
		background: transparent;
		color: var(--bg-error);
		box-shadow: inset 0 0 0 1.5px var(--bg-error);
	}
	.dangerSoft {
		background: color-mix(in srgb, var(--bg-error) 14%, transparent);
		color: var(--bg-error);
	}
	.deny {
		background: var(--bg-sunken);
		color: var(--bg-ink);
	}
	.dark {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.ghost {
		background: transparent;
		color: var(--bg-ink-2);
	}
	.link {
		background: transparent;
		color: var(--bg-ink);
		text-underline-offset: 4px;
		text-decoration-thickness: 1px;
	}

	.full {
		display: flex;
		width: 100%;
	}
	.full .label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	@media (hover: hover) {
		.secondary:not(:disabled):not([aria-disabled]):hover {
			box-shadow: inset 0 0 0 1px var(--bg-secondary-border-hover);
		}
		.danger:not(:disabled):not([aria-disabled]):hover {
			background: color-mix(in srgb, var(--bg-error) 12%, transparent);
		}
		.dangerSoft:not(:disabled):not([aria-disabled]):hover {
			background: color-mix(in srgb, var(--bg-error) 22%, transparent);
		}
		.deny:not(:disabled):not([aria-disabled]):hover {
			background: var(--bg-clear);
		}
		.dark:not(:disabled):not([aria-disabled]):hover {
			background: color-mix(in srgb, var(--bg-primary) 85%, var(--bg-card));
		}
		.ghost:not(:disabled):not([aria-disabled]):hover {
			background: color-mix(in srgb, var(--bg-ink) 7%, transparent);
			color: var(--bg-ink);
		}
		.link:not(:disabled):not([aria-disabled]):hover {
			text-decoration-line: underline;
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
