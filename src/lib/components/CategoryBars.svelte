<script lang="ts">
	import { REVIEW_CATEGORIES } from '#lib/trips/trips.ts';
	import type { CategoryScores } from '#lib/trips/types.ts';

	let { scores }: { scores: CategoryScores } = $props();

	const rated = $derived(
		REVIEW_CATEGORIES.flatMap(({ key, label }) => {
			const score = scores[key];
			return score === undefined ? [] : [{ label, score }];
		})
	);
</script>

{#if rated.length}
	<ul class="categories">
		{#each rated as category (category.label)}
			<li>
				<span>{category.label}</span>
				<span class="bar" aria-hidden="true">
					<span class="fill" style:width="{(category.score / 5) * 100}%"></span>
				</span>
				<span class="score">{category.score.toFixed(1)}</span>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.categories {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr));
		gap: 16px 48px;
		margin: 0;
		padding: 0 0 32px;
		border-bottom: 1px solid var(--bg-hairline);
		list-style: none;
	}
	li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 96px 32px;
		align-items: center;
		gap: 12px;
		font-size: 15px;
	}
	.bar {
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
	.score {
		font-size: 14px;
		font-weight: 500;
		text-align: right;
	}
</style>
