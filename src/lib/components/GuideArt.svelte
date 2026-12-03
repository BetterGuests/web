<script lang="ts">
	import type { GuideArtName } from '#lib/content/guides.ts';

	interface Props {
		name: GuideArtName;
	}

	let { name }: Props = $props();
</script>

<svg class="art" viewBox="0 0 360 320" aria-hidden="true" focusable="false">
	<circle class="blob" cx="180" cy="162" r="124" />

	{#if name === 'id'}
		<rect class="card" x="66" y="96" width="228" height="140" rx="20" />
		<rect class="sand" x="84" y="114" width="76" height="104" rx="12" />
		<circle class="line fillcard" cx="122" cy="152" r="17" />
		<path class="line" d="M96 204c3-20 14-30 26-30s23 10 26 30" />
		<rect class="bar" x="176" y="124" width="92" height="10" rx="5" />
		<rect class="bar soft" x="176" y="146" width="64" height="10" rx="5" />
		<rect class="bar soft" x="176" y="176" width="92" height="9" rx="4.5" />
		<rect class="bar soft" x="176" y="196" width="56" height="9" rx="4.5" />
		<circle class="badge" cx="282" cy="98" r="28" />
		<path class="tick" d="M269 98l9 9 16-18" />
		<circle class="spark" cx="48" cy="84" r="5" />
		<circle class="spark accent" cx="318" cy="214" r="4" />
	{:else if name === 'scan'}
		<rect class="card" x="76" y="104" width="208" height="126" rx="20" />
		<circle class="line fillcard" cx="122" cy="152" r="16" />
		<path class="line" d="M96 206c4-18 14-24 26-24s22 6 26 24" />
		<rect class="bar" x="170" y="136" width="88" height="10" rx="5" />
		<rect class="bar soft" x="170" y="158" width="62" height="10" rx="5" />
		<rect class="bar soft" x="170" y="190" width="88" height="10" rx="5" />
		<path class="line" d="M62 120V88h32M298 120V88h-32M62 216v32h32M298 216v32h-32" />
		<path class="scanline" d="M82 167h196" />
		<circle class="spark" cx="40" cy="170" r="5" />
		<circle class="spark accent" cx="322" cy="150" r="4" />
	{:else if name === 'confirm'}
		<rect class="card" x="58" y="96" width="244" height="132" rx="20" />
		<circle class="face" cx="96" cy="138" r="20" />
		<rect class="bar" x="130" y="126" width="100" height="10" rx="5" />
		<rect class="bar soft" x="130" y="148" width="66" height="9" rx="4.5" />
		<rect class="pill" x="78" y="180" width="132" height="32" rx="16" />
		<path class="tick thin light" d="M94 196l5 5 9-11" />
		<text class="label" x="116" y="201">ID reviewed</text>
		<circle class="badge" cx="290" cy="96" r="28" />
		<rect class="line fillcard" x="278" y="96" width="24" height="18" rx="4" />
		<path class="line" d="M283 96v-6a7 7 0 0 1 14 0v6" />
		<circle class="spark" cx="40" cy="70" r="5" />
		<circle class="spark accent" cx="318" cy="228" r="4" />
	{/if}
</svg>

<style>
	.art {
		display: block;
		width: 100%;
		max-width: 360px;
		height: auto;
		overflow: visible;
	}
	.blob {
		fill: var(--bg-ground);
		opacity: 0.6;
	}
	.card {
		fill: var(--bg-card);
		stroke: var(--bg-ink);
		stroke-width: 2;
	}
	.sand {
		fill: var(--bg-sand);
		stroke: var(--bg-ink);
		stroke-width: 2;
	}
	.line {
		fill: none;
		stroke: var(--bg-ink);
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.line.fillcard {
		fill: var(--bg-card);
	}
	.bar {
		fill: var(--bg-ink);
	}
	.bar.soft {
		fill: var(--bg-ink);
		opacity: 0.18;
	}
	.badge {
		fill: var(--bg-verified);
		stroke: var(--bg-ink);
		stroke-width: 2;
	}
	.tick {
		fill: none;
		stroke: var(--bg-ink);
		stroke-width: 4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.tick.thin {
		stroke-width: 2.5;
	}
	.tick.light {
		stroke: var(--bg-card);
	}
	.pill {
		fill: var(--bg-verified-ink);
		stroke: var(--bg-ink);
		stroke-width: 2;
	}
	.label {
		fill: var(--bg-card);
		font-family: var(--bg-sans);
		font-size: 14px;
		font-weight: 600;
	}
	.face {
		fill: var(--bg-sand);
		stroke: var(--bg-ink);
		stroke-width: 2;
	}
	.scanline {
		fill: none;
		stroke: var(--bg-accent);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.spark {
		fill: var(--bg-ink);
		opacity: 0.5;
	}
	.spark.accent {
		fill: var(--bg-accent);
		opacity: 1;
	}
</style>
