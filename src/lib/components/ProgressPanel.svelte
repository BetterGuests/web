<script lang="ts">
	import { steadyShare } from '#lib/ui/steadyProgress.ts';

	interface Props {
		title: string;
		note: string;
		done: number;
		total: number;
	}

	let { title, note, done, total }: Props = $props();

	const TICK_MS = 250;
	const MS_PER_SECOND = 1000;

	let shown = $state(0);

	$effect(() => {
		const timer = setInterval(() => {
			shown = steadyShare(shown, done, total, TICK_MS / MS_PER_SECOND);
		}, TICK_MS);
		return () => {
			clearInterval(timer);
		};
	});
</script>

<div class="panel">
	<strong>{title}</strong>
	<span
		class="track"
		role="progressbar"
		aria-label={title}
		aria-valuemin="0"
		aria-valuemax={total}
		aria-valuenow={done}
	>
		<span class="fill" style:scale={`${shown} 1`}></span>
	</span>
	<span class="note" role="status">{note}</span>
</div>

<style>
	.panel {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 100%;
		padding: 16px 0;
		text-align: center;
	}
	strong {
		font-size: 20px;
		font-weight: 600;
		line-height: 1.3;
		letter-spacing: -0.02em;
	}
	.track {
		overflow: hidden;
		height: 8px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.fill {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--bg-accent);
		transform-origin: left;
	}
	.note {
		overflow: hidden;
		color: var(--bg-ink-2);
		font-size: 15px;
		font-variant-numeric: tabular-nums;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: no-preference) {
		.fill {
			transition: scale 300ms linear;
		}
	}
</style>
