<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="frame">
	<div class="reservation-skeleton" role="status" aria-label="Loading reservation">
		<div class="content">
			<Skeleton height="140px" radius="var(--bg-radius-chip)" />
			<Skeleton height="260px" radius="var(--bg-radius-chip)" />
		</div>
		<div class="card">
			<Skeleton height="460px" radius="var(--bg-radius-chip)" />
		</div>
	</div>
</div>

<style>
	.frame {
		container-type: inline-size;
		width: 100%;
		max-width: var(--bg-detail-max);
	}
	.reservation-skeleton {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(300px, var(--bg-trip-card-width));
		align-items: start;
		gap: clamp(24px, 4cqi, 64px);
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 32px;
		min-width: 0;
	}
	@container (max-width: 720px) {
		.reservation-skeleton {
			grid-template-columns: minmax(0, 1fr);
		}
		.card {
			order: -1;
		}
	}
</style>
