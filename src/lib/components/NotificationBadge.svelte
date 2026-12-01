<script lang="ts">
	import { badgeLabel } from '#lib/notifications/badges.ts';

	let { count }: { count: number } = $props();
</script>

{#if count > 0}
	<span class="notification-badge">
		<span aria-hidden="true">{badgeLabel(count)}</span>
		<span class="spoken">{count} new</span>
	</span>
{/if}

<style>
	.notification-badge {
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-width: 20px;
		height: 20px;
		padding: 0 6px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-bubble-sent);
		color: var(--bg-bubble-sent-ink);
		font-family: var(--bg-sans);
		font-size: 12px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}
	.spoken {
		position: absolute;
		overflow: hidden;
		width: 1px;
		height: 1px;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
