<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="hero" role="status" aria-busy="true" aria-label="Loading profile">
	<div class="cover"><Skeleton height="100%" radius="0" /></div>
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
	.cover {
		box-sizing: border-box;
		height: 300px;
		margin-top: -8px;
		overflow: hidden;
		border-radius: 0 0 24px 24px;
	}
	.id {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 16px;
		margin-top: -35px;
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
		padding-top: 12px;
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
		.cover {
			width: calc(100% + 2 * var(--bg-page-x));
			height: calc(150px + env(safe-area-inset-top));
			margin-inline: calc(-1 * var(--bg-page-x));
			border-radius: 0;
		}
		.id {
			gap: 12px;
			margin: -27px 0 0 -4px;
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
