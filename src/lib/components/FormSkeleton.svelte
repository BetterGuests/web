<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="form-skeleton" role="status" aria-busy="true" aria-label="Loading">
	<Skeleton height="36px" width="60%" radius="12px" />
	<Skeleton height="18px" width="85%" radius="9px" />
	<Skeleton height="120px" radius="var(--bg-radius-chip)" />
	<Skeleton height="56px" radius="var(--bg-radius-chip)" />
	<Skeleton height="56px" radius="var(--bg-radius-chip)" />
</div>

<style>
	.form-skeleton {
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
	}
</style>
