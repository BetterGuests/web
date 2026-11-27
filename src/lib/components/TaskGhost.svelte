<script lang="ts">
	interface Props {
		taskKey: string;
		tone?: 'light' | 'ink';
	}

	let { taskKey, tone = 'light' }: Props = $props();
</script>

<svg class="ghost {tone}" viewBox="0 0 300 400" aria-hidden="true" focusable="false">
	{#if taskKey === 'run_dishwasher'}
		<path d="M30 70h240" />
		<rect x="50" y="78" width="200" height="190" rx="8" />
		<path d="M50 268l-26 96h252l-26-96" />
		<path d="M66 128h168M66 210h168" />
		{#each [80, 104, 128, 152, 176, 200, 224] as x (x)}
			<path class="thin" d="M{x} 128v-26M{x} 210v-30" />
		{/each}
		<circle class="thin" cx="104" cy="104" r="12" />
		<circle class="thin" cx="190" cy="186" r="16" />
		<path class="thin" d="M60 330h180" />
	{:else if taskKey === 'empty_fridge'}
		<rect x="48" y="30" width="150" height="340" rx="10" />
		<path d="M198 34l70 26v290l-70 20" />
		<path d="M60 110h126M60 180h126M60 250h126M60 310h126" />
		<path class="thin" d="M212 120l42 12M212 200l42 10M212 280l42 8" />
		<circle class="thin" cx="122" cy="52" r="6" />
	{:else if taskKey === 'wipe_counters'}
		<path d="M20 120h260" />
		<path class="thin" d="M20 150h260" />
		<path d="M20 210l40-50h180l40 50z" />
		<path d="M20 210v150h260V210" />
		<path class="thin" d="M100 220v140M200 220v140" />
		<path class="thin" d="M84 290h8M208 290h8" />
		<path class="thin" d="M200 120v-40h40" />
	{:else if taskKey === 'strip_beds'}
		<rect x="70" y="52" width="160" height="60" rx="12" />
		<path d="M64 112h172l34 190H30z" />
		<path class="thin" d="M30 302v40M270 302v40M30 342h240" />
		<path class="thin" d="M84 150h132M76 200h148M68 250h164" />
		<path d="M214 318l10 64h52l10-64z" />
		<path class="thin" d="M220 318c10-18 26-6 34-20 8 10 20 4 30 20" />
	{:else if taskKey === 'towels_in_hamper'}
		<path d="M66 150h168l-24 220H90z" />
		<path class="thin" d="M70 186h160" />
		<path d="M80 150c10-40 50-50 70-22 22-36 64-24 72 22" />
		<path class="thin" d="M110 150c8-20 30-24 40-10M160 150c6-14 26-18 36-4" />
		{#each [108, 150, 192] as x (x)}
			<path class="thin" d="M{x} 200v150" />
		{/each}
	{:else if taskKey === 'take_out_trash'}
		<path d="M70 140h160l-16 230H86z" />
		<path d="M64 128h172v12H64z" />
		<path d="M64 128l20-92h160l-8 92" />
		<path class="thin" d="M104 140c10 24 82 24 92 0" />
		<path class="thin" d="M136 128c4-14 24-14 28 0" />
		<circle class="thin" cx="98" cy="376" r="10" />
		<circle class="thin" cx="202" cy="376" r="10" />
	{:else if taskKey === 'lights_thermostat'}
		<rect x="60" y="90" width="180" height="220" rx="24" />
		<circle cx="150" cy="200" r="70" />
		<circle class="thin" cx="150" cy="200" r="52" />
		<text x="150" y="214" text-anchor="middle">72°</text>
		<path class="thin" d="M110 290h80" />
	{:else}
		<path d="M30 80V40h40M230 40h40v40M270 320v40h-40M70 360H30v-40" />
	{/if}
</svg>

<style>
	.ghost {
		display: block;
		width: 100%;
		height: 100%;
		fill: none;
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 10 8;
	}
	.ghost.light {
		stroke: rgba(255, 255, 255, 0.9);
		filter: drop-shadow(0 0 3px rgba(0, 0, 0, 0.55));
	}
	.ghost.ink {
		stroke: var(--bg-sand-ink);
	}
	.ink path,
	.ink rect,
	.ink circle {
		stroke-width: 1.6;
		stroke-dasharray: 3 3;
		vector-effect: non-scaling-stroke;
	}
	.ink .thin {
		stroke-width: 1.1;
	}
	.thin {
		stroke-width: 2;
		stroke-dasharray: 6 7;
		opacity: 0.8;
	}
	text {
		fill: currentColor;
		stroke: none;
		font-family: var(--bg-sans);
		font-size: 40px;
		font-weight: 500;
	}
	.light text {
		fill: rgba(255, 255, 255, 0.9);
	}
	.ink text {
		fill: var(--bg-sand-ink);
	}
	@media (prefers-reduced-motion: no-preference) {
		.ghost.light {
			animation: breathe 2.4s ease-in-out infinite;
		}
	}
	@keyframes breathe {
		50% {
			opacity: 0.6;
		}
	}
</style>
