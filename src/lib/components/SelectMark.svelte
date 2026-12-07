<script lang="ts">
	import { CheckMark } from '#lib/brand/index.ts';

	interface Props {
		label: string;
		selected: boolean;
		onclick: () => void;
	}

	let { label, selected, onclick }: Props = $props();
</script>

<button
	type="button"
	class="cover"
	aria-pressed={selected}
	aria-label={`Select ${label}`}
	{onclick}
>
	<span class="spot"><CheckMark checked={selected} size={32} tone="glass" /></span>
</button>

<style>
	.cover {
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		aspect-ratio: 1;
		z-index: 2;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-photo);
		corner-shape: var(--bg-corner);
		background: transparent;
		cursor: pointer;
	}
	.spot {
		position: absolute;
		top: 10px;
		right: 10px;
	}
	.cover:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.spot {
			transition: scale 120ms var(--bg-hover-ease);
		}
		.cover:active .spot {
			scale: 0.9;
		}
	}
</style>
