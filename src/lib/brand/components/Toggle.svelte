<script>
	/**
	 * @typedef {Object} Props
	 * @property {string} label
	 * @property {string} [sub]
	 * @property {boolean} [checked]
	 * @property {boolean} [disabled]
	 * @property {boolean} [divider]
	 * @property {string} [name]
	 * @property {(checked: boolean) => void} [onchange]
	 */

	/** @type {Props} */
	let {
		label,
		sub,
		checked = $bindable(false),
		disabled = false,
		divider = true,
		name,
		onchange
	} = $props();

	const id = $props.id();
	const subId = `${id}-sub`;
</script>

<label class="bg-toggle" class:divider class:disabled>
	<span class="text">
		<span class="label">{label}</span>
		{#if sub}<span class="sub" id={subId}>{sub}</span>{/if}
	</span>
	<input
		type="checkbox"
		role="switch"
		{name}
		{disabled}
		bind:checked
		aria-describedby={sub ? subId : undefined}
		onchange={() => onchange?.(checked)}
	/>
	<span class="track" aria-hidden="true"><span class="thumb"></span></span>
</label>

<style>
	.bg-toggle {
		position: relative;
		display: flex;
		align-items: center;
		gap: 14px;
		box-sizing: border-box;
		width: 100%;
		min-height: 56px;
		padding: 10px 0;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		cursor: pointer;
	}
	.divider {
		box-shadow: 0 -1px 0 var(--bg-hairline);
	}
	.disabled {
		opacity: 0.35;
		cursor: default;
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
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}
	.track {
		position: relative;
		flex: 0 0 auto;
		box-sizing: border-box;
		width: 52px;
		height: 32px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		box-shadow: inset 0 0 0 1.5px var(--bg-ink-3);
	}
	.thumb {
		position: absolute;
		top: 6px;
		left: 6px;
		width: 20px;
		height: 20px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink-3);
	}
	input:checked ~ .track {
		background: var(--bg-primary);
		box-shadow: none;
	}
	input:checked ~ .track .thumb {
		background: var(--bg-on-primary);
		translate: 20px 0;
	}
	input:focus-visible ~ .track {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.track,
		.thumb {
			transition:
				background-color var(--bg-hover-time) var(--bg-hover-ease),
				box-shadow var(--bg-hover-time) var(--bg-hover-ease),
				translate var(--bg-card-time) var(--bg-card-ease);
		}
	}
</style>
