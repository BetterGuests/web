<script lang="ts">
	interface Props {
		duration?: number;
		delay?: number;
		colorFrom?: string;
		colorTo?: string;
		borderWidth?: number;
	}

	let {
		duration = 12,
		delay = 0,
		colorFrom = '#ffaa40',
		colorTo = '#9c40ff',
		borderWidth = 1.5
	}: Props = $props();
</script>

<div
	class="border-beam"
	aria-hidden="true"
	style:--beam-duration="{duration}s"
	style:--beam-delay="-{delay}s"
	style:--beam-from={colorFrom}
	style:--beam-to={colorTo}
	style:--beam-width="{borderWidth}px"
></div>

<style>
	@property --beam-angle {
		syntax: '<angle>';
		initial-value: 0deg;
		inherits: false;
	}
	.border-beam {
		position: absolute;
		inset: 0;
		box-sizing: border-box;
		padding: var(--beam-width);
		border-radius: inherit;
		background: linear-gradient(
			var(--beam-angle),
			transparent 35%,
			var(--beam-from) 50%,
			var(--beam-to) 65%,
			transparent 80%
		);
		-webkit-mask:
			linear-gradient(#fff 0 0) content-box,
			linear-gradient(#fff 0 0);
		-webkit-mask-composite: xor;
		mask:
			linear-gradient(#fff 0 0) content-box,
			linear-gradient(#fff 0 0);
		mask-composite: exclude;
		pointer-events: none;
		animation: border-beam-spin var(--beam-duration) linear var(--beam-delay) infinite;
	}
	@keyframes border-beam-spin {
		to {
			--beam-angle: 360deg;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.border-beam {
			display: none;
		}
	}
</style>
