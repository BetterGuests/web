<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		checked?: boolean;
		disabled?: boolean;
		name?: string;
		onchange?: (checked: boolean) => void;
		children: Snippet;
	}

	let { checked = $bindable(false), disabled = false, name, onchange, children }: Props = $props();
</script>

<label class="bg-checkbox" class:disabled>
	<input type="checkbox" {name} {disabled} bind:checked onchange={() => onchange?.(checked)} />
	<span class="box" aria-hidden="true">
		<svg viewBox="0 0 24 24" width="24" height="24" fill="none">
			<path d="M6.5 12.5l4 4 7.5-8.5" pathLength="1" />
		</svg>
	</span>
	<span class="text">{@render children()}</span>
</label>

<style>
	.bg-checkbox {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: 14px;
		color: var(--bg-ink-2);
		font-family: var(--bg-sans);
		font-size: 14px;
		line-height: 1.45;
		cursor: pointer;
	}
	.disabled {
		opacity: 0.35;
		cursor: default;
	}
	input {
		position: absolute;
		top: 0;
		left: 0;
		width: 24px;
		height: 24px;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}
	.box {
		position: relative;
		flex: 0 0 auto;
		width: 24px;
		height: 24px;
		border-radius: 8px;
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1.5px var(--bg-ink-3);
	}
	.box::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		box-shadow: inset 0 0 0 1.5px var(--bg-ink);
		opacity: 0;
		pointer-events: none;
	}
	svg {
		position: absolute;
		inset: 0;
		overflow: visible;
	}
	path {
		stroke: var(--bg-on-primary);
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
	}
	input:checked + .box {
		background: var(--bg-primary);
		box-shadow: none;
	}
	input:checked + .box path {
		stroke-dashoffset: 0;
	}
	.bg-checkbox:hover input:not(:disabled) + .box::before {
		opacity: 1;
		scale: 1.22;
	}
	input:focus-visible + .box {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	input:active:not(:disabled) + .box {
		transform: scale(0.9);
	}
	@media (prefers-reduced-motion: no-preference) {
		.box {
			--bg-pop-ease: cubic-bezier(0.34, 1.56, 0.64, 1);
			transition:
				background-color var(--bg-hover-time) var(--bg-hover-ease),
				box-shadow var(--bg-hover-time) var(--bg-hover-ease),
				transform 120ms var(--bg-hover-ease);
		}
		@supports (animation-timing-function: linear(0, 1)) {
			.box {
				--bg-pop-ease: linear(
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
		.box::before {
			scale: 1;
			transition:
				opacity var(--bg-hover-time) var(--bg-hover-ease),
				scale 260ms var(--bg-pop-ease);
		}
		path {
			transition:
				stroke-dashoffset 100ms var(--bg-hover-ease),
				stroke 100ms var(--bg-hover-ease);
		}
		input:checked + .box path {
			transition:
				stroke-dashoffset 260ms var(--bg-card-ease) 70ms,
				stroke 100ms var(--bg-hover-ease);
		}
		input:checked + .box {
			animation: bg-checkbox-pop 380ms var(--bg-card-ease);
		}
	}
	@keyframes bg-checkbox-pop {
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
