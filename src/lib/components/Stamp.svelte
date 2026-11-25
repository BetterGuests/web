<script lang="ts">
	interface Props {
		size?: number;
		color?: string;
		label?: string;
		flipping?: boolean;
		stamping?: boolean;
		onflipend?: () => void;
	}

	let {
		size = 24,
		color = 'var(--bg-accent)',
		label = '',
		flipping = false,
		stamping = false,
		onflipend
	}: Props = $props();

	const uid = $props.id();
</script>

<svg
	class:flipping
	class:stamping
	onanimationend={onflipend}
	width={size}
	height={size}
	viewBox="0 0 24 24"
	role={label ? 'img' : undefined}
	aria-label={label || undefined}
	aria-hidden={label ? undefined : 'true'}
>
	<mask id="check-{uid}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"
		><rect width="24" height="24" fill="#fff" /><path
			d="M8.7 12.1l2.2 2.2 4.4-4.6"
			fill="none"
			stroke="#000"
			stroke-width="1.15"
			stroke-linecap="butt"
			stroke-linejoin="miter"
		/></mask
	><circle
		class="ring"
		cx="12"
		cy="12"
		r="11.1"
		pathLength="1"
		fill="none"
		stroke={color}
		stroke-width="0.7"
	/><circle
		class="shock"
		cx="12"
		cy="12"
		r="11.1"
		fill="none"
		stroke={color}
		stroke-width="0.7"
	/><path
		class="badge"
		mask="url(#check-{uid})"
		fill={color}
		stroke={color}
		stroke-width="0.5"
		stroke-linejoin="miter"
		d="M12.000 2.900L14.045 4.369L16.550 4.119L17.586 6.414L19.881 7.450L19.631 9.955L21.100 12.000L19.631 14.045L19.881 16.550L17.586 17.586L16.550 19.881L14.045 19.631L12.000 21.100L9.955 19.631L7.450 19.881L6.414 17.586L4.119 16.550L4.369 14.045L2.900 12.000L4.369 9.955L4.119 7.450L6.414 6.414L7.450 4.119L9.955 4.369Z"
	/>
</svg>

<style>
	svg {
		overflow: visible;
	}
	.shock {
		opacity: 0;
		transform-origin: 12px 12px;
	}
	.badge {
		transform-origin: 12px 12px;
	}
	@keyframes coin-flip {
		0%,
		100% {
			transform: scaleX(1);
		}
		25%,
		75% {
			transform: scaleX(-1);
		}
		50% {
			transform: scaleX(1);
		}
	}
	@keyframes ring-draw {
		from {
			stroke-dasharray: 1.02 1.02;
			stroke-dashoffset: 1.02;
		}
		to {
			stroke-dasharray: 1.02 1.02;
			stroke-dashoffset: 0;
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.flipping .badge {
			animation: coin-flip 1500ms ease-in-out;
		}
		.flipping .ring {
			animation: ring-draw 1500ms cubic-bezier(0.3, 0.6, 0.3, 1);
		}
	}
	@keyframes stamp-press {
		0% {
			opacity: 0;
			transform: translateY(-5px) scale(1.35) rotate(-4deg);
		}
		38% {
			opacity: 1;
			transform: translateY(0) scale(0.94) rotate(1deg);
		}
		62% {
			transform: translateY(0) scale(1.025) rotate(-0.5deg);
		}
		82% {
			transform: scale(0.992) rotate(0deg);
		}
		100% {
			opacity: 1;
			transform: scale(1) rotate(0deg);
		}
	}
	@keyframes stamp-ring {
		0%,
		37% {
			opacity: 0;
			transform: rotate(-90deg) scale(1.1);
		}
		38% {
			opacity: 1;
			transform: rotate(-90deg) scale(0.95);
		}
		70%,
		100% {
			opacity: 1;
			transform: rotate(-90deg) scale(1);
		}
	}
	@keyframes stamp-shock {
		0%,
		37% {
			opacity: 0;
			transform: scale(0.95);
		}
		42% {
			opacity: 0.14;
			transform: scale(1);
		}
		100% {
			opacity: 0;
			transform: scale(1.18);
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.stamping .badge {
			animation: stamp-press 1100ms cubic-bezier(0.25, 0.1, 0.25, 1) both;
		}
		.stamping .ring {
			animation: stamp-ring 1100ms ease-out both;
		}
		.stamping .shock {
			animation: stamp-shock 1300ms ease-out both;
		}
	}
	.ring {
		transform: rotate(-90deg);
		transform-origin: 12px 12px;
	}
</style>
