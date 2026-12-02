<script lang="ts">
	import CheckMark from '#lib/brand/components/CheckMark.svelte';
	import { prefersReducedMotion } from '#lib/brand/index.ts';

	let { active }: { active: boolean } = $props();

	const FIRST_TICK_MS = 600;
	const TICK_GAP_MS = 550;

	const chores = [
		{ art: '/icons/task-dishwasher.webp', label: 'Run the dishwasher' },
		{ art: '/icons/task-strip-bed.webp', label: 'Strip the beds' },
		{ art: '/icons/task-take-out-trash.webp', label: 'Take out the trash' },
		{ art: '/icons/task-light-switch.webp', label: 'Lights off' }
	];

	let ticked = $state(0);

	$effect(() => {
		if (!active) return;
		if (prefersReducedMotion()) {
			ticked = chores.length;
			return;
		}
		ticked = 0;
		const timers = chores.map((_, index) =>
			setTimeout(
				() => {
					ticked = index + 1;
				},
				FIRST_TICK_MS + index * TICK_GAP_MS
			)
		);
		return () => {
			for (const timer of timers) clearTimeout(timer);
		};
	});
</script>

<ul class="chores">
	{#each chores as chore, index (chore.label)}
		<li class:done={index < ticked}>
			<img src={chore.art} alt="" width="80" height="80" />
			<span>{chore.label}</span>
			<CheckMark checked={index < ticked} size={26} />
		</li>
	{/each}
</ul>

<style>
	.chores {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: min(100%, 360px);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 2px 14px;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font-size: 15px;
		font-weight: 500;
	}
	img {
		width: 80px;
		height: 80px;
		object-fit: contain;
	}
	span {
		flex: 1;
	}
	@media (prefers-reduced-motion: no-preference) {
		li {
			transition: scale var(--bg-card-time) var(--bg-card-ease);
		}
		li.done {
			scale: 1.02;
		}
	}
	@media (max-width: 720px) {
		li {
			padding: 4px 14px;
		}
		img {
			width: 64px;
			height: 64px;
		}
	}
	@media (max-width: 720px) and (max-height: 740px) {
		.chores {
			gap: 8px;
		}
		img {
			width: 44px;
			height: 44px;
		}
	}
</style>
