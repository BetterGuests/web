<script lang="ts">
	import type { SearchPanel as PanelName } from '#lib/stays/types.ts';

	interface Props {
		nodes: Partial<Record<PanelName, HTMLElement>>;
		active: PanelName | null;
		inset: number;
	}

	let { nodes, active, inset }: Props = $props();

	let left = $state(0);
	let width = $state(0);
	let visible = $state(false);
	let travel = $state(false);
	let seen = false;

	const node = $derived(active ? nodes[active] : undefined);

	$effect(() => {
		if (!node) {
			visible = false;
			seen = false;
			return;
		}
		const measure = () => {
			left = node.offsetLeft;
			width = node.offsetWidth;
		};
		measure();
		travel = seen;
		seen = true;
		visible = true;
		const observer = new ResizeObserver(() => {
			travel = false;
			measure();
		});
		observer.observe(node);
		return () => {
			observer.disconnect();
		};
	});
</script>

<span
	class="slider"
	class:visible
	class:travel
	style:translate="{left}px 0"
	style:width="{width}px"
	style:top="{inset}px"
	style:bottom="{inset}px"
	aria-hidden="true"
></span>

<style>
	.slider {
		position: absolute;
		left: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		opacity: 0;
		pointer-events: none;
		scale: 0.92;
	}
	.slider.visible {
		opacity: 1;
		scale: 1;
	}

	@media (prefers-reduced-motion: no-preference) {
		.slider {
			transition:
				opacity 200ms var(--ease-out),
				scale var(--spring-smooth-time) var(--spring-smooth);
		}
		.slider.travel {
			transition:
				translate var(--spring-smooth-time) var(--spring-smooth),
				opacity 200ms var(--ease-out),
				scale var(--spring-smooth-time) var(--spring-smooth);
		}
	}
</style>
