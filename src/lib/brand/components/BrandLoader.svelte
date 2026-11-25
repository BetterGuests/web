<script lang="ts">
	interface Props {
		message?: string;
		minHeight?: string;
	}

	let { message = 'Loading', minHeight = '60vh' }: Props = $props();
</script>

<div class="loader" style:min-height={minHeight} role="status">
	<svg class="spinner" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
		<circle class="track" cx="24" cy="24" r="20" />
		<circle class="arc" cx="24" cy="24" r="20" pathLength="1" />
	</svg>
	<p class="message">{message}</p>
</div>

<style>
	.loader {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 14px;
		width: 100%;
		text-align: center;
	}
	.spinner {
		fill: none;
		stroke-width: 3.5;
		stroke-linecap: round;
	}
	.track {
		stroke: var(--bg-hairline);
	}
	.arc {
		stroke: var(--bg-accent);
		stroke-dasharray: 0.28 0.72;
		transform-origin: 24px 24px;
	}
	.message {
		margin: 0;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		font-size: 16px;
		font-weight: 500;
	}
	@media (prefers-reduced-motion: no-preference) {
		.arc {
			animation:
				loader-spin 900ms linear infinite,
				loader-stretch 1.8s ease-in-out infinite;
		}
	}
	@keyframes loader-spin {
		to {
			rotate: 360deg;
		}
	}
	@keyframes loader-stretch {
		50% {
			stroke-dasharray: 0.62 0.38;
		}
	}
</style>
