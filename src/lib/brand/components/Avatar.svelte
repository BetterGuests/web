<script>
	/**
	 * @typedef {'sm' | 'md' | 'lg'} Size
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {string} [src]
	 * @property {Size} [size]
	 * @property {string} [label]
	 */

	/** @type {Props} */
	let { name = '', src, size = 'md', label } = $props();

	let failedSrc = $state('');
	const showPhoto = $derived(!!src && failedSrc !== src);
	const initial = $derived(name.trim().charAt(0).toUpperCase());
</script>

<span
	class="bg-avatar {size}"
	class:photo={showPhoto}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
>
	{#if showPhoto}
		<img {src} alt="" onerror={() => (failedSrc = src ?? '')} />
	{:else}
		{initial}
	{/if}
</span>

<style>
	.bg-avatar {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		box-sizing: border-box;
		width: 56px;
		height: 56px;
		overflow: hidden;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-family: var(--bg-serif);
		font-size: 26px;
		line-height: 1;
		text-align: center;
		user-select: none;
	}
	.sm {
		width: 44px;
		height: 44px;
		font-size: 20px;
	}
	.lg {
		width: 96px;
		height: 96px;
		font-size: 44px;
	}
	.photo {
		background: var(--bg-sunken);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
