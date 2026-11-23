<script>
	import './stay-row.css';
	import Skeleton from './Skeleton.svelte';
	import ListingCardSkeleton from './ListingCardSkeleton.svelte';

	/**
	 * @typedef {Object} Props
	 * @property {boolean} [header]
	 * @property {number} [count]
	 */

	/** @type {Props} */
	let { header = true, count = 5 } = $props();
</script>

{#snippet list()}
	<ul class="bg-stay-list" aria-hidden="true">
		{#each { length: count } as _, index (index)}
			<li class="bg-stay-item"><ListingCardSkeleton /></li>
		{/each}
	</ul>
{/snippet}

{#if header}
	<div class="bg-stay-row" aria-hidden="true">
		<div class="bg-stay-head">
			<Skeleton width="168px" height="22px" radius="8px" />
			<div class="arrows">
				<span class="bg-stay-arrow disabled">
					<svg width="16" height="16" viewBox="0 0 24 24"><path d="M14.5 6l-6 6 6 6" /></svg>
				</span>
				<span class="bg-stay-arrow disabled">
					<svg width="16" height="16" viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6" /></svg>
				</span>
			</div>
		</div>
		{@render list()}
	</div>
{:else}
	{@render list()}
{/if}

<style>
	.arrows {
		display: flex;
		gap: 8px;
	}
	.disabled {
		color: var(--bg-ink-3);
		opacity: 0.45;
	}
</style>
