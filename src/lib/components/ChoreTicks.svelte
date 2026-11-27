<script lang="ts">
	import CheckMark from '#lib/brand/components/CheckMark.svelte';
	import { prefersReducedMotion } from '#lib/brand/index.ts';

	let { active }: { active: boolean } = $props();

	const FIRST_TICK_MS = 600;
	const TICK_GAP_MS = 550;

	const chores = [
		{ art: '/icons/task-washing-machine.webp', label: 'Run the dishwasher' },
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
			<img src={chore.art} alt="" width="40" height="40" />
			<span>{chore.label}</span>
			<CheckMark checked={index < ticked} size={26} />
		</li>
	{/each}
</ul>

<style>
	.chores {
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: min(100%, 320px);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 14px;
		border-radius: 18px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font-size: 15px;
		font-weight: 500;
	}
	img {
		width: 40px;
		height: 40px;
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
		.chores {
			gap: 4px;
		}
		li {
			padding: 3px 12px;
			font-size: 13px;
		}
		img {
			width: 26px;
			height: 26px;
		}
	}
</style>
