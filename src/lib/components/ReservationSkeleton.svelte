<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="reservation-skeleton" role="status" aria-label="Loading reservation">
	<div class="content">
		<Skeleton height="180px" radius="40px" />
		<Skeleton height="260px" radius="40px" />
	</div>
	<div class="card">
		<Skeleton height="460px" radius="40px" />
	</div>
</div>

<style>
	.reservation-skeleton {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(300px, var(--bg-trip-card-width));
		align-items: start;
		gap: clamp(24px, 5vw, 64px);
		width: 100%;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	@media (max-width: 900px) {
		.reservation-skeleton {
			grid-template-columns: minmax(0, 1fr);
		}
		.card {
			order: -1;
		}
	}
</style>
