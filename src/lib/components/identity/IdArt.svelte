<script lang="ts">
	export type IdArtName = 'front' | 'back' | 'passport' | 'selfie' | 'phone' | 'agreement';

	interface Props {
		name: IdArtName;
		done?: boolean;
	}

	let { name, done = false }: Props = $props();

	const BARS = [
		[22, 3],
		[28, 2],
		[33, 5],
		[41, 2],
		[46, 2],
		[51, 4],
		[58, 2],
		[63, 6],
		[72, 2],
		[77, 3],
		[83, 2],
		[88, 5],
		[96, 2]
	] as const;
</script>

<svg class="id-art" viewBox="0 0 120 88" aria-hidden="true" focusable="false">
	<ellipse class="blob" cx="60" cy="46" rx="54" ry="40" />

	{#if name === 'front'}
		<rect class="card" x="14" y="18" width="92" height="58" rx="9" />
		<rect class="sand" x="22" y="28" width="28" height="38" rx="6" />
		<circle class="line fill" cx="36" cy="42" r="7" />
		<path class="line" d="M27 62c1-8 5-11 9-11s8 3 9 11" />
		<rect class="accent" x="58" y="29" width="38" height="6" rx="3" />
		<rect class="soft" x="58" y="42" width="28" height="5" rx="2.5" />
		<rect class="soft" x="58" y="52" width="38" height="5" rx="2.5" />
		<rect class="soft" x="58" y="62" width="20" height="5" rx="2.5" />
	{:else if name === 'back'}
		<rect class="card" x="14" y="18" width="92" height="58" rx="9" />
		<rect class="ink" x="14" y="27" width="92" height="9" />
		{#each BARS as [x, width] (x)}
			<rect class="ink" {x} y="46" {width} height="18" />
		{/each}
		<path class="scan" d="M18 55h84" />
	{:else if name === 'passport'}
		<rect class="sand" x="30" y="8" width="62" height="76" rx="8" />
		<path class="line" d="M38 8v76" />
		<circle class="line fill" cx="65" cy="35" r="14" />
		<path class="line" d="M51 35h28M65 21c-9 8-9 20 0 28M65 21c9 8 9 20 0 28" />
		<rect class="accent" x="51" y="60" width="28" height="5" rx="2.5" />
		<path class="mrz" d="M46 72h38M46 77h38" />
	{:else if name === 'selfie'}
		<ellipse class="card" cx="60" cy="45" rx="27" ry="36" />
		<circle class="line fill" cx="60" cy="38" r="11" />
		<path class="line" d="M42 68c2-12 9-17 18-17s16 5 18 17" />
		<path class="frame" d="M20 24V12h12M100 24V12H88M20 64v12h12M100 64v12H88" />
	{:else if name === 'phone'}
		<rect class="card" x="40" y="6" width="42" height="76" rx="10" />
		<path class="line" d="M54 13h14" />
		<rect class="sand" x="50" y="26" width="62" height="28" rx="14" />
		<circle class="ink" cx="66" cy="40" r="3" />
		<circle class="ink" cx="78" cy="40" r="3" />
		<circle class="ink" cx="90" cy="40" r="3" />
		<circle class="accent" cx="102" cy="40" r="3" />
		<rect class="soft" x="49" y="64" width="24" height="5" rx="2.5" />
	{:else}
		<rect class="card" x="28" y="8" width="58" height="74" rx="9" />
		<rect class="ink" x="38" y="20" width="30" height="6" rx="3" />
		<rect class="soft" x="38" y="33" width="38" height="5" rx="2.5" />
		<rect class="soft" x="38" y="43" width="38" height="5" rx="2.5" />
		<rect class="soft" x="38" y="53" width="24" height="5" rx="2.5" />
		<path class="line" d="M39 71c4-8 7-8 7-2s4 4 7-2 5 3 11 0" />
		<path class="sand" d="M96 26l10 6-22 38-11 7 1-13z" />
		<path class="line" d="M74 64l10 6" />
	{/if}

	{#if done}
		<g class="done">
			<circle class="badge" cx="100" cy="68" r="14" />
			<path class="tick" d="M93.5 68l4.5 4.5 8-9" pathLength="1" />
		</g>
	{/if}
</svg>

<style>
	.id-art {
		display: block;
		flex: 0 0 auto;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.blob {
		fill: var(--bg-sunken);
	}
	.card,
	.fill {
		fill: var(--bg-card);
	}
	.sand {
		fill: var(--bg-sand);
	}
	.card,
	.sand,
	.badge {
		stroke: var(--bg-ink);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.line,
	.frame,
	.mrz,
	.scan,
	.tick {
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.line {
		stroke: var(--bg-ink);
		stroke-width: 2;
	}
	.line:not(.fill) {
		fill: none;
	}
	.ink {
		fill: var(--bg-ink);
	}
	.soft {
		fill: var(--bg-ink);
		opacity: 0.18;
	}
	.accent {
		fill: var(--bg-accent);
	}
	.frame {
		fill: none;
		stroke: var(--bg-accent);
		stroke-width: 3;
	}
	.mrz {
		fill: none;
		stroke: var(--bg-ink);
		stroke-width: 2;
		stroke-dasharray: 3 3;
	}
	.scan {
		fill: none;
		stroke: var(--bg-accent);
		stroke-width: 2.5;
	}
	.badge {
		fill: var(--bg-verified);
	}
	.tick {
		fill: none;
		stroke: var(--bg-ink);
		stroke-width: 3.5;
	}
	@media (prefers-reduced-motion: no-preference) {
		.scan {
			animation: id-scan 2400ms ease-in-out 2;
		}
		.done .tick {
			animation: id-tick 500ms var(--ease-out) backwards;
		}
	}
	@keyframes id-scan {
		0%,
		100% {
			transform: translateY(0);
		}
		30% {
			transform: translateY(-8px);
		}
		70% {
			transform: translateY(8px);
		}
	}
	@keyframes id-tick {
		from {
			stroke-dasharray: 1 1;
			stroke-dashoffset: 1;
		}
		to {
			stroke-dasharray: 1 1;
			stroke-dashoffset: 0;
		}
	}
</style>
