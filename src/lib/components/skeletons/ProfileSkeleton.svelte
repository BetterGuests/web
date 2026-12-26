<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="hero" role="status" aria-busy="true" aria-label="Loading profile">
	<div class="id" aria-hidden="true">
		<span class="ring"><span class="face"><Skeleton height="100%" radius="999px" /></span></span>
		<span class="who">
			<Skeleton width="180px" height="24px" radius="8px" />
			<Skeleton width="130px" height="13px" radius="6px" />
		</span>
	</div>
	<div class="bar" aria-hidden="true">
		<span class="edit"><Skeleton height="100%" radius="999px" /></span>
		<span class="share"><Skeleton height="100%" radius="999px" /></span>
	</div>
</div>

<style>
	.hero {
		display: flex;
		flex-direction: column;
		gap: 20px;
		width: 100%;
	}
	.id {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.ring {
		display: flex;
		flex: 0 0 auto;
		padding: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ground);
	}
	.face {
		display: block;
		width: 96px;
		height: 96px;
	}
	.who {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	.bar {
		display: flex;
		justify-content: space-between;
		gap: 8px;
	}
	.edit {
		width: 139px;
		height: 52px;
	}
	.share {
		width: 118px;
		height: 52px;
	}
	@media (max-width: 640px) {
		.id {
			gap: 12px;
			margin-left: -4px;
		}
		.face {
			width: 80px;
			height: 80px;
		}
		.edit {
			flex: 1 1 auto;
			height: 40px;
		}
		.share {
			width: 40px;
			height: 40px;
		}
	}
</style>
