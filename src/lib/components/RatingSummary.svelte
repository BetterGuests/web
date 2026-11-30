<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Laurel from '#lib/components/Laurel.svelte';
	import { ratingSpread } from '#lib/trips/ratingSpread.ts';
	import { REVIEW_CATEGORIES } from '#lib/trips/trips.ts';
	import type { CategoryKey, ListingReviews } from '#lib/trips/types.ts';

	interface Props {
		score: string;
		count: number;
		badge?: string | undefined;
		reviews: ListingReviews;
	}

	let { score, count, badge, reviews }: Props = $props();

	const CATEGORY_ICONS: Readonly<Record<CategoryKey, string>> = {
		cleanliness: 'sun',
		accuracy: 'check',
		check_in: 'key',
		communication: 'chat',
		location: 'pin',
		value: 'coin'
	};

	const spread = $derived(ratingSpread(reviews.reviews, count));
	const rated = $derived(
		REVIEW_CATEGORIES.flatMap(({ key, label }) => {
			const value = reviews.categories[key];
			return value === undefined ? [] : [{ key, label, value }];
		})
	);
</script>

<div class="hero">
	<div class="crest">
		<Laurel side="left" size={112} />
		<span class="score">{score}</span>
		<Laurel side="right" size={112} />
	</div>
	<strong class="title">{badge ?? 'Guest rating'}</strong>
	<span class="note">Average from {count} {count === 1 ? 'review' : 'reviews'}</span>
</div>

{#if spread.length || rated.length}
	<div class="breakdown">
		{#if spread.length}
			<div class="spread">
				<span>Overall rating</span>
				<ul>
					{#each spread as row (row.stars)}
						<li aria-label="{row.stars} stars: {Math.round(row.share * 100)}%">
							<span aria-hidden="true">{row.stars}</span>
							<span class="bar" aria-hidden="true">
								<span class="fill" style:width="{row.share * 100}%"></span>
							</span>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
		{#if rated.length}
			<ul class="categories">
				{#each rated as category (category.key)}
					<li>
						<span>{category.label}</span>
						<strong>{category.value.toFixed(1)}</strong>
						<span class="glyph"><Icon name={CATEGORY_ICONS[category.key]} size={28} /></span>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}

<style>
	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		text-align: center;
	}
	.crest {
		display: flex;
		align-items: center;
		gap: 20px;
	}
	.score {
		font-family: var(--bg-serif);
		font-size: clamp(72px, 12vw, 112px);
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.04em;
		line-height: 1;
	}
	.title {
		font-size: 22px;
		font-weight: 600;
	}
	.note {
		color: var(--bg-ink-2);
		font-size: 16px;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.breakdown {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		gap: 28px;
		padding-bottom: 32px;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.spread {
		display: flex;
		flex-direction: column;
		gap: 6px;
		width: min(100%, 320px);
		margin-inline: auto;
		font-size: 14px;
		font-weight: 500;
	}
	.categories {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		row-gap: 24px;
	}
	.categories li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		min-width: 0;
		padding: 0 2px;
		font-size: clamp(12px, 4cqi, 13px);
		font-weight: 500;
		text-align: center;
		overflow-wrap: anywhere;
	}
	.categories li:not(:nth-child(3n + 1)) {
		border-left: 1px solid var(--bg-hairline);
	}
	@container (min-width: 620px) {
		.categories {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
		.categories li:not(:first-child) {
			border-left: 1px solid var(--bg-hairline);
		}
	}
	.glyph {
		display: flex;
		margin-top: auto;
		padding-top: 10px;
	}
	.spread ul {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.spread li {
		display: flex;
		align-items: center;
		gap: 8px;
		color: var(--bg-ink-2);
		font-size: 11px;
		line-height: 1.3;
	}
	.bar {
		flex: 1;
		height: 4px;
		overflow: hidden;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
	}
	.fill {
		display: block;
		height: 100%;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink);
	}
</style>
