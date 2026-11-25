<script lang="ts">
	interface Props {
		message?: string;
		minHeight?: string;
	}

	let { message = 'Getting everything ready…', minHeight = '70vh' }: Props = $props();

	const uid = $props.id();

	const BADGE =
		'M12 2.9L14.045 4.369L16.55 4.119L17.586 6.414L19.881 7.45L19.631 9.955L21.1 12L19.631 14.045L19.881 16.55L17.586 17.586L16.55 19.881L14.045 19.631L12 21.1L9.955 19.631L7.45 19.881L6.414 17.586L4.119 16.55L4.369 14.045L2.9 12L4.369 9.955L4.119 7.45L6.414 6.414L7.45 4.119L9.955 4.369Z';
	const CHECK = 'M8.7 12.1l2.2 2.2 4.4-4.6';
	const MARK_TRANSFORM = 'translate(240 160) scale(8) translate(-12 -12)';

	const FRAMES = [
		{ cx: 240, cy: 160, r: 88.8, dash: 'long', turn: 'slow' },
		{ cx: 240, cy: 160, r: 63.2, dash: 'short', turn: 'reverse' },
		{ cx: 136, cy: 118, r: 54, dash: 'long', turn: 'reverse' },
		{ cx: 130, cy: 188, r: 34, dash: 'short', turn: 'slow' },
		{ cx: 338, cy: 214, r: 46, dash: 'short', turn: 'slow' }
	];

	const ORBITS = [
		{ cx: 240, cy: 160, r: 88.8, dot: 3.5, seconds: 3.2, start: 0, reverse: false },
		{ cx: 240, cy: 160, r: 88.8, dot: 2, seconds: 3.2, start: 180, reverse: false },
		{ cx: 136, cy: 118, r: 54, dot: 2.5, seconds: 5, start: 60, reverse: true },
		{ cx: 130, cy: 188, r: 34, dot: 2, seconds: 3.8, start: 200, reverse: false },
		{ cx: 338, cy: 214, r: 46, dot: 2.5, seconds: 4.4, start: 300, reverse: true }
	];
</script>

<div class="loader" style:min-height={minHeight} role="status">
	<svg class="art" viewBox="0 0 480 320" aria-hidden="true">
		<defs>
			<pattern
				id="hatch-{uid}"
				width="0.7"
				height="0.7"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate(35)"
			>
				<line class="hatch" x1="0" y1="0" x2="0" y2="0.7" />
			</pattern>
			<mask id="cut-{uid}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
				<rect width="24" height="24" fill="#fff" />
				<path d={CHECK} fill="none" stroke="#000" stroke-width="1.6" />
			</mask>
		</defs>

		<g class="guides">
			<line x1="40" y1="160" x2="440" y2="160" />
			<line x1="240" y1="22" x2="240" y2="298" />
			<line x1="150" y1="263.3" x2="336" y2="68.9" />
		</g>

		{#each FRAMES as frame, index (index)}
			<circle
				class="frame {frame.dash} {frame.turn}"
				style:transform-origin="{frame.cx}px {frame.cy}px"
				cx={frame.cx}
				cy={frame.cy}
				r={frame.r}
			/>
		{/each}

		<g transform={MARK_TRANSFORM}>
			<path class="fill" d={BADGE} fill="url(#hatch-{uid})" mask="url(#cut-{uid})" />
			<path class="outline" d={BADGE} />
			<path class="outline check" d={CHECK} />
			<path class="trace" d={BADGE} pathLength="1" />
			<path class="trace check-trace" d={CHECK} pathLength="1" />
		</g>

		{#each ORBITS as orbit, index (index)}
			<g transform="rotate({orbit.start} {orbit.cx} {orbit.cy})">
				<g
					class="orbit"
					class:backwards={orbit.reverse}
					style:transform-origin="{orbit.cx}px {orbit.cy}px"
					style:animation-duration="{orbit.seconds}s"
				>
					<circle class="dot" cx={orbit.cx + orbit.r} cy={orbit.cy} r={orbit.dot} />
				</g>
			</g>
		{/each}

		<circle class="dot runner across" cx="40" cy="160" r="2" />
		<circle class="dot runner diagonal" cx="150" cy="263.3" r="2" />
	</svg>
	<p class="message">{message}</p>
</div>

<style>
	.loader {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8px;
		width: 100%;
	}
	.art {
		display: block;
		width: min(480px, 100%);
		height: auto;
		overflow: visible;
	}
	.guides line,
	.frame {
		fill: none;
		vector-effect: non-scaling-stroke;
	}
	.outline,
	.trace {
		fill: none;
	}
	.guides line,
	.frame {
		stroke: var(--bg-ink-3);
		stroke-width: 1;
	}
	.guides line {
		stroke-dasharray: 2 5;
	}
	.long {
		stroke-dasharray: 7 7;
	}
	.short {
		stroke-dasharray: 3 5;
	}
	.hatch {
		stroke: var(--bg-accent);
		stroke-width: 0.12;
		opacity: 0.85;
	}
	.outline {
		stroke: var(--bg-ink-3);
		stroke-width: 0.16;
		stroke-linejoin: round;
	}
	.check {
		stroke-linecap: round;
	}
	.trace {
		stroke: var(--bg-accent);
		stroke-width: 0.26;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 0.22 0.78;
	}
	.check-trace {
		stroke-dasharray: 1;
	}
	.dot {
		fill: var(--bg-accent);
	}
	.runner {
		opacity: 0;
	}
	.message {
		margin: 0;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		font-size: 16px;
		text-align: center;
	}

	@keyframes turn {
		to {
			transform: rotate(360deg);
		}
	}
	@keyframes lap {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}
	@keyframes sign {
		0% {
			stroke-dashoffset: 1;
			opacity: 1;
		}
		40%,
		80% {
			stroke-dashoffset: 0;
			opacity: 1;
		}
		100% {
			stroke-dashoffset: 0;
			opacity: 0;
		}
	}
	@keyframes breathe {
		0%,
		100% {
			opacity: 0.45;
		}
		50% {
			opacity: 1;
		}
	}
	@keyframes run-across {
		0% {
			transform: translate(0, 0);
			opacity: 0;
		}
		15%,
		85% {
			opacity: 1;
		}
		100% {
			transform: translate(400px, 0);
			opacity: 0;
		}
	}
	@keyframes run-diagonal {
		0% {
			transform: translate(0, 0);
			opacity: 0;
		}
		15%,
		85% {
			opacity: 1;
		}
		100% {
			transform: translate(186px, -194.4px);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.slow {
			animation: turn 40s linear infinite;
		}
		.reverse {
			animation: turn 32s linear infinite reverse;
		}
		.orbit {
			animation-name: turn;
			animation-timing-function: linear;
			animation-iteration-count: infinite;
		}
		.backwards {
			animation-direction: reverse;
		}
		.trace {
			animation: lap 2.4s linear infinite;
		}
		.check-trace {
			animation: sign 2.4s ease-in-out infinite;
		}
		.fill {
			animation: breathe 2.4s ease-in-out infinite;
		}
		.across {
			animation: run-across 3.6s ease-in-out infinite;
		}
		.diagonal {
			animation: run-diagonal 2.8s ease-in-out 1.2s infinite;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.trace {
			display: none;
		}
	}
</style>
