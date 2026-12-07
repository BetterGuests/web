<script lang="ts">
	import Stamp from '#lib/components/Stamp.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';

	interface Props {
		/** The hole the live game shows through. */
		screen?: HTMLElement;
		button?: HTMLButtonElement;
		disabled?: boolean;
		onplay: () => void;
	}

	let { screen = $bindable(), button = $bindable(), disabled = false, onplay }: Props = $props();
</script>

<button
	bind:this={button}
	type="button"
	class="cabinet"
	aria-label="Play Lost & Pound on the arcade machine"
	{disabled}
	onclick={onplay}
>
	<svg viewBox="0 0 420 640" aria-hidden="true">
		<defs>
			<linearGradient id="cab-leather" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stop-color="#f0701f" />
				<stop offset="0.55" stop-color="#ea580c" />
				<stop offset="1" stop-color="#c74a08" />
			</linearGradient>
			<linearGradient id="cab-side" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stop-color="#7a2d06" />
				<stop offset="0.07" stop-color="#b8440a" />
				<stop offset="0.93" stop-color="#b8440a" />
				<stop offset="1" stop-color="#7a2d06" />
			</linearGradient>
			<linearGradient id="cab-panel" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#2a211b" />
				<stop offset="1" stop-color="#4a3a2e" />
			</linearGradient>
			<radialGradient id="cab-marquee" cx="0.5" cy="0.6" r="0.7">
				<stop offset="0" stop-color="#fffdf6" />
				<stop offset="1" stop-color="#f6dfc0" />
			</radialGradient>
			<radialGradient id="cab-floor">
				<stop offset="0" stop-color="#000000" stop-opacity="0.34" />
				<stop offset="1" stop-color="#000000" stop-opacity="0" />
			</radialGradient>
			<pattern id="cab-grain" width="180" height="180" patternUnits="userSpaceOnUse">
				<image href="/leather-grain.jpg" width="180" height="180" />
			</pattern>
		</defs>
		<ellipse cx="210" cy="618" rx="208" ry="20" fill="url(#cab-floor)" />
		<path
			d="M44 10h332q14 0 14 14v82l-10 14v256l24 74v22l-20 14v118q0 12-12 12H48q-12 0-12-12V486l-20-14v-22l24-74V120l-10-14V24q0-14 14-14z"
			fill="url(#cab-side)"
		/>
		<rect x="40" y="18" width="340" height="86" rx="8" fill="#2a211b" />
		<rect class="lamp" x="46" y="24" width="328" height="74" rx="5" fill="url(#cab-marquee)" />
		<rect x="52" y="116" width="316" height="258" rx="10" fill="#17110d" />
		<rect x="62" y="126" width="296" height="227" rx="16" fill="#0c0806" />
		<rect x="62.5" y="126.5" width="295" height="226" rx="16" fill="none" stroke="#4a3a2e" />
		<g fill="#4a3a2e">
			{#each [172, 188, 204, 220, 236] as x (x)}
				<rect {x} y="361" width="10" height="3" rx="1.5" />
			{/each}
		</g>
		<path d="M50 380h320l28 72H22z" fill="url(#cab-panel)" />
		<path d="M50 380h320l1.5 4h-323z" fill="#6b5645" />
		<path d="M22 452h376v14q0 6-6 6H28q-6 0-6-6z" fill="url(#cab-leather)" />
		<g class="stick">
			<ellipse cx="122" cy="426" rx="27" ry="12" fill="#17110d" />
			<path d="M119 424l1-34h5l1 34z" fill="#b9b0a3" />
			<circle cx="122.5" cy="386" r="13" fill="#ea580c" />
			<circle cx="118" cy="381" r="4" fill="#ffc29a" />
		</g>
		{#each [{ x: 238, y: 420, tone: '#8a3a9c' }, { x: 288, y: 408, tone: '#d94a08' }, { x: 334, y: 424, tone: '#2a6fb5' }] as knob (knob.x)}
			<ellipse cx={knob.x} cy={knob.y + 5} rx="19" ry="11" fill="#17110d" />
			<ellipse cx={knob.x} cy={knob.y} rx="16" ry="9" fill={knob.tone} />
			<ellipse cx={knob.x - 4} cy={knob.y - 3} rx="6" ry="2.5" fill="#ffffff" opacity="0.4" />
		{/each}
		<rect x="50" y="480" width="320" height="118" rx="8" fill="url(#cab-leather)" />
		<rect class="grain" x="50" y="480" width="320" height="118" rx="8" fill="url(#cab-grain)" />
		<rect
			x="59"
			y="489"
			width="302"
			height="100"
			rx="5"
			fill="none"
			stroke="#ffe8d2"
			stroke-opacity="0.7"
			stroke-width="2"
			stroke-dasharray="7 5"
		/>
		<rect x="160" y="502" width="100" height="76" rx="6" fill="#2a211b" />
		{#each [172, 216] as x (x)}
			<rect {x} y="513" width="32" height="36" rx="4" fill="#17110d" />
			<rect class="coin" x={x + 14} y="519" width="4" height="22" rx="2" fill="#ff8a3c" />
		{/each}
		<rect x="180" y="558" width="60" height="11" rx="4" fill="#17110d" />
	</svg>
	<span class="marquee">
		<Stamp size={30} color="#1f1b16" />
		<Wordmark />
	</span>
	<span class="screen" bind:this={screen}></span>
</button>

<style>
	.cabinet {
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: 420 / 640;
		padding: 0;
		border: 0;
		border-radius: 24px;
		background: none;
		color: #1f1b16;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}
	.cabinet:disabled {
		cursor: default;
	}
	.cabinet:focus-visible {
		outline: 3px solid var(--bg-focus);
		outline-offset: 4px;
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	.grain {
		mix-blend-mode: overlay;
		opacity: 0.3;
	}
	/* Percentages of the 420 by 640 drawing. */
	.marquee {
		position: absolute;
		top: 3.75%;
		left: 11%;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 4%;
		width: 78%;
		height: 11.56%;
		font-size: clamp(20px, 2.2vw, 28px);
		pointer-events: none;
	}
	.screen {
		position: absolute;
		top: 21.09%;
		left: 17.14%;
		width: 65.72%;
		height: 32.5%;
		border-radius: 10px;
		background: radial-gradient(#3b2560, #1c1226);
	}
	.stick {
		transform-box: fill-box;
		transform-origin: 50% 85%;
	}
	@media (prefers-reduced-motion: no-preference) {
		.stick {
			transition: transform var(--spring-bouncy-time) var(--spring-bouncy);
		}
		.coin {
			animation: coin 1600ms ease-in-out infinite alternate;
		}
		@media (hover: hover) {
			.cabinet:enabled:hover .stick {
				transform: rotate(14deg);
			}
		}
	}
	.lamp {
		transition: filter var(--motion-base) ease-out;
	}
	@media (hover: hover) {
		.cabinet:enabled:hover .lamp {
			filter: drop-shadow(0 0 14px #ffb066);
		}
	}
	@keyframes coin {
		from {
			opacity: 0.45;
		}
	}
</style>
