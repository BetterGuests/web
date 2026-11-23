<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { smoothHeight, stepIn, stepOut } from '#lib/ui/motion.ts';

	interface Props {
		step: string;
		order: string[];
		children: Snippet<[string]>;
	}

	let { step, order, children }: Props = $props();

	let direction = $state(1);
	let previous = untrack(() => step);

	$effect.pre(() => {
		const next = step;
		if (next === previous) return;
		direction = order.indexOf(next) >= order.indexOf(previous) ? 1 : -1;
		previous = next;
	});
</script>

<div class="stage" use:smoothHeight>
	<div class="track">
		{#key step}
			<div class="panel" in:stepIn|local={{ direction }} out:stepOut|local={{ direction }}>
				{@render children(step)}
			</div>
		{/key}
	</div>
</div>

<style>
	.stage {
		width: 100%;
	}
	.track {
		position: relative;
		display: flow-root;
	}

	@media (prefers-reduced-motion: no-preference) {
		.stage {
			transition: height var(--motion-base) var(--ease-out);
		}
	}
</style>
