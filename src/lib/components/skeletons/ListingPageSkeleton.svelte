<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="main" role="status" aria-busy="true" aria-label="Loading listing">
	<div class="title-row" aria-hidden="true">
		<Skeleton width="140px" height="18px" radius="6px" />
		<Skeleton width="min(420px, 80%)" height="40px" radius="10px" />
	</div>
	<div class="gallery" aria-hidden="true">
		{#each [0, 1, 2, 3, 4] as photo (photo)}
			<span class="photo"><Skeleton height="100%" radius="0" /></span>
		{/each}
	</div>
	<div class="columns" aria-hidden="true">
		<div class="details">
			<Skeleton width="60%" height="24px" radius="8px" />
			<Skeleton width="45%" height="18px" radius="6px" />
			<Skeleton height="72px" radius="var(--bg-radius-card)" />
			<Skeleton height="180px" radius="var(--bg-radius-card)" />
		</div>
		<div class="sidebar"><Skeleton height="360px" radius="var(--bg-radius-card)" /></div>
	</div>
</div>

<style>
	.main {
		display: flex;
		flex-direction: column;
		gap: 32px;
		box-sizing: border-box;
		width: 100%;
		max-width: calc(var(--bg-detail-max) + 2 * var(--bg-page-x));
		margin-inline: auto;
		padding: 16px var(--bg-page-x) 96px;
	}
	.title-row {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.gallery {
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) repeat(2, minmax(0, 1fr));
		grid-template-rows: repeat(2, minmax(0, 1fr));
		gap: 8px;
		height: clamp(300px, 34vw, 440px);
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
	}
	.photo:first-child {
		grid-row: span 2;
	}
	.columns {
		display: flex;
		align-items: flex-start;
		gap: clamp(24px, 5vw, 64px);
	}
	.details {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	.sidebar {
		flex: 0 0 clamp(300px, 33%, 372px);
	}
	@media (max-width: 720px) {
		.main {
			gap: 16px;
			padding-top: 0;
		}
		.gallery {
			order: -1;
			display: block;
			height: auto;
			aspect-ratio: 4 / 3;
			margin-inline: calc(-1 * var(--bg-page-x));
			border-radius: 0;
		}
		.photo {
			display: none;
		}
		.photo:first-child {
			display: block;
			height: 100%;
		}
		.title-row,
		.details {
			align-items: center;
		}
		.details > :global(:nth-child(n + 3)) {
			align-self: stretch;
		}
		.sidebar {
			display: none;
		}
	}
</style>
