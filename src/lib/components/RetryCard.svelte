<script lang="ts">
	import { Button } from '#lib/brand/index.ts';

	interface Props {
		message: string;
		busy: boolean;
		onretry: () => void;
	}

	let { message, busy, onretry }: Props = $props();
</script>

<div class="card">
	<p role="alert">{message}</p>
	<Button variant="secondary" size="md" loading={busy} onclick={onretry}>Try again</Button>
</div>

<style>
	.card {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 16px;
		border-radius: var(--bg-radius-card);
		corner-shape: squircle;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
</style>
