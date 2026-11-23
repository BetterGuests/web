<script>
	/**
	 * @typedef {Object} Props
	 * @property {string} [width]
	 * @property {string} [height]
	 * @property {string} [radius]
	 */

	/** @type {Props} */
	let { width = '100%', height = '16px', radius = 'var(--bg-radius-chip)' } = $props();
</script>

<span class="bg-skeleton" style:width style:height style:border-radius={radius} aria-hidden="true"
></span>

<style>
	.bg-skeleton {
		--skeleton-base: var(--bg-sunken);
		--skeleton-glint: color-mix(in srgb, var(--bg-ink) 4%, var(--bg-sunken));
		display: block;
		max-width: 100%;
		background-color: var(--skeleton-base);
		background-image: linear-gradient(
			100deg,
			var(--skeleton-base) 30%,
			var(--skeleton-glint) 50%,
			var(--skeleton-base) 70%
		);
		background-size: 300% 100%;
		background-position: 100% 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.bg-skeleton {
			animation: bg-shimmer var(--motion-shimmer, 1800ms) ease-in-out infinite;
		}
	}
</style>
