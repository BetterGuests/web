<script>
	/**
	 * @typedef {Object} Props
	 * @property {string} [label]
	 */

	/** @type {Props} */
	let { label } = $props();
</script>

{#if label}
	<div class="bg-divider">
		<span class="line" aria-hidden="true"></span>
		<span class="text">{label}</span>
		<span class="line" aria-hidden="true"></span>
	</div>
{:else}
	<hr class="bg-divider plain" />
{/if}

<style>
	.bg-divider {
		display: flex;
		align-items: center;
		gap: 16px;
		width: 100%;
		margin: 0;
		color: var(--bg-ink-3);
		font-family: var(--bg-sans);
		font-size: 13px;
	}
	.plain {
		display: block;
		height: 0;
		border: 0;
		border-top: 1px solid var(--bg-hairline);
	}
	.line {
		flex: 1 1 auto;
		height: 1px;
		background: var(--bg-hairline);
	}
	.text {
		flex: 0 0 auto;
	}
</style>
