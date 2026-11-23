<script>
	/**
	 * @typedef {'default' | 'green' | 'muted' | 'serif'} Tone
	 * @typedef {Object} Props
	 * @property {string} label
	 * @property {string} [sub]
	 * @property {string} [value]
	 * @property {Tone} [tone]
	 * @property {string} [href]
	 * @property {() => void} [onclick]
	 * @property {boolean} [disabled]
	 * @property {boolean} [divider]
	 */

	/** @type {Props} */
	let {
		label,
		sub,
		value,
		tone = 'default',
		href,
		onclick,
		disabled = false,
		divider = true
	} = $props();
</script>

{#snippet inner()}
	<span class="text">
		<span class="label">{label}</span>
		{#if sub}<span class="sub">{sub}</span>{/if}
	</span>
	{#if value}<span class="value {tone}">{value}</span>{/if}
	{#if href || onclick}
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
			class="chevron"><path d="M9 6l6 6-6 6" /></svg
		>
	{/if}
{/snippet}

{#if href}
	<a class="bg-row" class:divider {href}>{@render inner()}</a>
{:else if onclick}
	<button type="button" class="bg-row action" class:divider {disabled} {onclick}>
		{@render inner()}
	</button>
{:else}
	<div class="bg-row" class:divider>{@render inner()}</div>
{/if}

<style>
	.bg-row {
		display: flex;
		align-items: center;
		gap: 14px;
		box-sizing: border-box;
		width: 100%;
		min-height: 56px;
		padding: 10px 0;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		text-decoration: none;
	}
	.divider {
		box-shadow: 0 -1px 0 var(--bg-hairline);
	}
	.action {
		border: 0;
		background: transparent;
		font-size: inherit;
		text-align: left;
		cursor: pointer;
	}
	.action:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	@media (prefers-reduced-motion: no-preference) {
		a.bg-row,
		button.action {
			transition: scale var(--bg-hover-time) var(--bg-hover-ease);
		}
		a.bg-row:active,
		button.action:not(:disabled):active {
			scale: var(--motion-press-scale);
			transition-duration: var(--motion-press);
		}
	}
	a.bg-row:focus-visible,
	button.bg-row:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
		border-radius: var(--bg-radius-chip);
	}
	.text {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.label {
		font-size: 15px;
	}
	.sub {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.value {
		font-size: 14px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.value.green {
		color: var(--bg-verified-ink);
	}
	.value.muted {
		color: var(--bg-ink-3);
	}
	.value.serif {
		font-family: var(--bg-serif);
		font-size: 22px;
		font-weight: 400;
		letter-spacing: -0.02em;
	}
	.chevron {
		flex: 0 0 auto;
		color: var(--bg-ink-3);
	}
</style>
