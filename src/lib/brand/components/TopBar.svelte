<!--
	BetterGuests TopBar (Svelte 5). Matches "Component — Top bar" on the design canvas.

	<TopBar backHref="/trips/123" title="Your trip" />
	<TopBar backHref="/trips/123" actionLabel="Checkout 11 am" />
	<TopBar close backHref="/trips/123" />
-->
<script>
	/**
	 * @typedef {Object} Props
	 * @property {string} [title] Newsreader 24. Leave empty when the page has its own big heading.
	 * @property {string} [backHref] Shows the round back (or close) button.
	 * @property {boolean} [close] Use an × instead of a back arrow.
	 * @property {string} [actionLabel] Text on the right, e.g. "Checkout 11 am".
	 * @property {string} [actionHref] Makes the action a link.
	 * @property {() => void} [onaction] Makes the action a button.
	 */

	/** @type {Props} */
	let { title = '', backHref, close = false, actionLabel, actionHref, onaction } = $props();
</script>

<header class="bg-top-bar">
	{#if backHref}
		<a class="round" href={backHref} aria-label={close ? 'Close' : 'Back'}>
			<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
				><path d={close ? 'M6 6l12 12M18 6L6 18' : 'M15 5l-7 7 7 7'} /></svg
			>
		</a>
	{/if}
	<span class="title">{title}</span>
	{#if actionLabel}
		{#if actionHref}
			<a class="action" href={actionHref}>{actionLabel}</a>
		{:else if onaction}
			<button type="button" class="action" onclick={onaction}>{actionLabel}</button>
		{:else}
			<span class="action static">{actionLabel}</span>
		{/if}
	{/if}
</header>

<style>
	.bg-top-bar {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 64px;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
	}
	.round {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
		color: inherit;
		transition: box-shadow var(--bg-hover-time) var(--bg-hover-ease);
	}
	.round:hover {
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border-hover);
	}
	.round:focus-visible,
	.action:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.title {
		flex: 1 1 auto;
		min-width: 0;
		overflow: hidden;
		font-family: var(--bg-serif);
		font-size: 24px;
		font-optical-sizing: auto;
		letter-spacing: -0.03em;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.action {
		padding: 12px 4px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 15px;
		font-weight: 600;
		text-decoration: none;
		cursor: pointer;
		white-space: nowrap;
	}
	.action.static {
		cursor: default;
	}
</style>
