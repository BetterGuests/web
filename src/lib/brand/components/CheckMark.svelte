<script lang="ts">
	interface Props {
		checked: boolean;
		size?: number;
		tone?: 'solid' | 'glass';
	}

	let { checked, size = 24, tone = 'solid' }: Props = $props();
</script>

<span class="check-mark {tone}" class:checked style:--check-size={`${size}px`} aria-hidden="true">
	<svg viewBox="0 0 24 24" fill="none">
		<path d="M6.5 12.5l4 4 7.5-8.5" pathLength="1" />
	</svg>
</span>

<style>
	.check-mark {
		--check-ink: #fff;
		--check-fill: var(--bg-accent);
		--check-wrap: #fff;
		position: relative;
		display: block;
		flex: 0 0 auto;
		width: var(--check-size);
		height: var(--check-size);
		border-radius: calc(var(--check-size) / 3);
	}
	.solid {
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1.5px var(--bg-ink-3);
	}
	.glass {
		background: var(--bg-glass);
		backdrop-filter: blur(18px) saturate(1.4);
		-webkit-backdrop-filter: blur(18px) saturate(1.4);
	}
	.check-mark::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		box-shadow: inset 0 0 0 1.5px var(--bg-ink);
		opacity: var(--check-ring, 0);
		scale: var(--check-ring-scale, 1);
		pointer-events: none;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	path {
		stroke: var(--check-ink);
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		opacity: 0;
	}
	.checked {
		background: var(--check-fill);
		box-shadow: 0 0 0 2px var(--check-wrap);
	}
	.checked path {
		stroke-dashoffset: 0;
		opacity: 1;
	}
	@media (prefers-reduced-motion: no-preference) {
		.check-mark {
			--check-pop-ease: cubic-bezier(0.34, 1.56, 0.64, 1);
			transition:
				background-color var(--bg-hover-time) var(--bg-hover-ease),
				box-shadow var(--bg-hover-time) var(--bg-hover-ease),
				transform 120ms var(--bg-hover-ease);
		}
		@supports (animation-timing-function: linear(0, 1)) {
			.check-mark {
				--check-pop-ease: linear(
					0,
					0.18 8%,
					0.62 20%,
					0.95 32%,
					1.07 42%,
					1.08 50%,
					1.03 62%,
					0.99 74%,
					1 100%
				);
			}
		}
		.check-mark::before {
			transition:
				opacity var(--bg-hover-time) var(--bg-hover-ease),
				scale 260ms var(--check-pop-ease);
		}
		path {
			transition:
				stroke-dashoffset 100ms var(--bg-hover-ease),
				opacity 100ms var(--bg-hover-ease);
		}
		.checked path {
			transition:
				stroke-dashoffset 260ms var(--bg-card-ease) 70ms,
				opacity 40ms linear 70ms;
		}
		.checked {
			animation: check-pop 380ms var(--bg-card-ease);
		}
	}
	@keyframes check-pop {
		0% {
			scale: 1;
		}
		35% {
			scale: 0.84 1.12;
		}
		65% {
			scale: 1.08 0.95;
		}
		100% {
			scale: 1;
		}
	}
</style>
