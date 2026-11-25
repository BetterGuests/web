<script lang="ts">
	import type { GuideArtName } from '#lib/content/guides.ts';

	interface Props {
		name: GuideArtName;
	}

	let { name }: Props = $props();
</script>

<svg class="art" viewBox="0 0 360 320" aria-hidden="true" focusable="false">
	<circle class="blob" cx="180" cy="162" r="124" />

	{#if name === 'verify'}
		<rect class="card" x="76" y="104" width="208" height="126" rx="20" />
		<path class="line" d="M102 160l24-20 24 20v26h-48z" />
		<path class="line" d="M118 186v-14h16v14" />
		<rect class="bar" x="168" y="134" width="88" height="10" rx="5" />
		<rect class="bar soft" x="168" y="156" width="62" height="10" rx="5" />
		<rect class="bar soft" x="102" y="202" width="154" height="10" rx="5" />
		<circle class="badge" cx="274" cy="108" r="28" />
		<path class="tick" d="M261 108l9 9 16-18" />
		<circle class="spark" cx="62" cy="86" r="5" />
		<circle class="spark accent" cx="306" cy="196" r="4" />
	{:else if name === 'id'}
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
	{:else if name === 'tasks'}
		<rect class="card" x="124" y="40" width="128" height="232" rx="26" />
		<rect class="sand" x="136" y="58" width="104" height="146" rx="14" />
		<rect class="line fillcard" x="158" y="84" width="60" height="86" rx="8" />
		<path class="line" d="M158 112h60" />
		<circle class="line" cx="188" cy="141" r="9" />
		<circle class="shutter" cx="188" cy="238" r="16" />
		<rect class="card" x="46" y="150" width="134" height="104" rx="18" />
		<circle class="badge small" cx="72" cy="178" r="10" />
		<path class="tick thin" d="M67 178l4 4 7-8" />
		<rect class="bar" x="92" y="173" width="68" height="9" rx="4.5" />
		<circle class="badge small" cx="72" cy="206" r="10" />
		<path class="tick thin" d="M67 206l4 4 7-8" />
		<rect class="bar" x="92" y="201" width="52" height="9" rx="4.5" />
		<circle class="ring" cx="72" cy="234" r="10" />
		<rect class="bar soft" x="92" y="229" width="60" height="9" rx="4.5" />
		<circle class="spark accent" cx="290" cy="92" r="5" />
		<circle class="spark" cx="300" cy="216" r="4" />
	{:else if name === 'review'}
		<rect class="card" x="60" y="92" width="150" height="120" rx="20" />
		<rect class="sand" x="72" y="104" width="126" height="96" rx="12" />
		<circle class="sun" cx="166" cy="130" r="10" />
		<path class="hill" d="M72 188l34-40 26 28 18-18 48 30z" />
		<rect class="pill" x="170" y="62" width="122" height="34" rx="17" />
		<path class="tick thin light" d="M188 79l6 6 11-12" />
		<text class="label" x="214" y="84">Approved</text>
		<circle class="face" cx="244" cy="206" r="36" />
		<circle class="line fillcard" cx="244" cy="196" r="12" />
		<path class="line" d="M222 232c3-14 12-20 22-20s19 6 22 20" />
		<circle class="badge small" cx="272" cy="176" r="14" />
		<path class="tick thin" d="M265 176l5 5 9-10" />
		<circle class="spark" cx="48" cy="60" r="5" />
		<circle class="spark accent" cx="310" cy="120" r="4" />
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
	{:else if name === 'selfie'}
		<rect class="card" x="124" y="40" width="128" height="232" rx="26" />
		<rect class="sand" x="136" y="58" width="104" height="146" rx="14" />
		<circle class="line fillcard" cx="188" cy="118" r="16" />
		<path class="line" d="M158 186c4-22 14-30 30-30s26 8 30 30" />
		<path class="line" d="M148 84V70h14M228 84V70h-14M148 188v14h14M228 188v14h-14" />
		<circle class="shutter" cx="188" cy="238" r="16" />
		<circle class="badge" cx="262" cy="92" r="26" />
		<path class="tick" d="M250 92l9 9 15-17" />
		<circle class="spark" cx="82" cy="110" r="5" />
		<circle class="spark accent" cx="296" cy="214" r="4" />
	{:else if name === 'confirm'}
		<rect class="card" x="58" y="96" width="244" height="132" rx="20" />
		<circle class="face" cx="96" cy="138" r="20" />
		<rect class="bar" x="130" y="126" width="100" height="10" rx="5" />
		<rect class="bar soft" x="130" y="148" width="66" height="9" rx="4.5" />
		<rect class="pill" x="78" y="180" width="132" height="32" rx="16" />
		<path class="tick thin light" d="M94 196l5 5 9-11" />
		<text class="label" x="116" y="201">ID matched</text>
		<circle class="badge" cx="290" cy="96" r="28" />
		<rect class="line fillcard" x="278" y="96" width="24" height="18" rx="4" />
		<path class="line" d="M283 96v-6a7 7 0 0 1 14 0v6" />
		<circle class="spark" cx="40" cy="70" r="5" />
		<circle class="spark accent" cx="318" cy="228" r="4" />
	{:else if name === 'delete'}
		<rect class="card" x="58" y="116" width="188" height="120" rx="20" />
		<circle class="line fillcard" cx="100" cy="158" r="14" />
		<path class="line" d="M78 214c3-16 11-22 22-22s19 6 22 22" />
		<rect class="bar soft" x="148" y="146" width="72" height="10" rx="5" />
		<rect class="bar soft" x="148" y="168" width="52" height="10" rx="5" />
		<path class="cross" d="M84 138l140 80M224 138L84 218" />
		<circle class="coin" cx="262" cy="104" r="46" />
		<circle class="coin-ring" cx="262" cy="104" r="37" />
		<text class="amount" x="262" y="115">30d</text>
		<path class="plus" d="M52 84v16M44 92h16" />
		<path class="plus accent" d="M318 214v14M311 221h14" />
	{:else if name === 'flag'}
		<rect class="card" x="58" y="118" width="176" height="124" rx="20" />
		<rect class="bar" x="82" y="148" width="104" height="10" rx="5" />
		<rect class="bar soft" x="82" y="172" width="76" height="10" rx="5" />
		<rect class="bar soft" x="82" y="196" width="120" height="10" rx="5" />
		<path class="line" d="M268 56v164" />
		<path class="flagfill" d="M268 60h52l-14 24 14 24h-52z" />
		<ellipse class="sand" cx="268" cy="226" rx="26" ry="8" />
		<circle class="spark" cx="48" cy="80" r="5" />
		<circle class="spark accent" cx="310" cy="176" r="4" />
	{:else if name === 'evidence'}
		<rect class="card" x="38" y="96" width="136" height="124" rx="18" />
		<rect class="sand" x="48" y="106" width="116" height="74" rx="10" />
		<circle class="sun" cx="138" cy="128" r="9" />
		<path class="hill" d="M48 180l28-30 20 20 16-14 52 24z" />
		<rect class="pill" x="52" y="190" width="66" height="22" rx="11" />
		<text class="label small" x="64" y="205">Guest</text>
		<circle class="badge small" cx="170" cy="98" r="13" />
		<path class="tick thin" d="M163 98l5 5 9-10" />
		<rect class="card" x="186" y="96" width="136" height="124" rx="18" />
		<rect class="sand" x="196" y="106" width="116" height="74" rx="10" />
		<circle class="sun" cx="286" cy="128" r="9" />
		<path class="hill" d="M196 180l28-30 20 20 16-14 52 24z" />
		<rect class="pill" x="200" y="190" width="58" height="22" rx="11" />
		<text class="label small" x="212" y="205">Host</text>
		<circle class="badge small" cx="318" cy="98" r="13" />
		<path class="tick thin" d="M311 98l5 5 9-10" />
		<path class="plus accent" d="M180 258v14M173 265h14" />
		<circle class="spark" cx="60" cy="256" r="5" />
	{:else if name === 'team'}
		<rect class="card" x="40" y="100" width="164" height="124" rx="20" />
		<rect class="sand" x="52" y="112" width="140" height="82" rx="12" />
		<circle class="sun" cx="164" cy="134" r="10" />
		<path class="hill" d="M52 194l36-40 28 28 20-18 56 30z" />
		<rect class="bar soft" x="58" y="204" width="90" height="9" rx="4.5" />
		<circle class="lens" cx="236" cy="150" r="42" />
		<path class="handle" d="M266 182l36 40" />
		<path class="line" d="M214 150c8-14 16-20 22-20s14 6 22 20" />
		<circle class="spark accent" cx="306" cy="92" r="5" />
		<circle class="spark" cx="40" cy="64" r="5" />
	{:else if name === 'decision'}
		<path class="line" d="M180 82v152" />
		<rect class="card" x="132" y="232" width="96" height="18" rx="9" />
		<circle class="coin" cx="180" cy="78" r="14" />
		<path class="line" d="M92 104h176" />
		<path class="line" d="M92 104l-34 66M92 104l34 66M268 104l-34 66M268 104l34 66" />
		<path class="pan" d="M52 170h80c0 24-18 38-40 38s-40-14-40-38z" />
		<path class="pan" d="M228 170h80c0 24-18 38-40 38s-40-14-40-38z" />
		<circle class="badge" cx="300" cy="64" r="26" />
		<path class="tick" d="M288 64l9 9 15-17" />
		<circle class="spark" cx="52" cy="62" r="5" />
		<circle class="spark accent" cx="64" cy="250" r="4" />
	{:else}
		<rect class="card" x="58" y="132" width="184" height="116" rx="20" />
		<rect class="stripe" x="58" y="162" width="184" height="26" />
		<rect class="bar" x="78" y="208" width="52" height="10" rx="5" />
		<rect class="bar soft" x="78" y="226" width="34" height="8" rx="4" />
		<circle class="coin" cx="248" cy="106" r="46" />
		<circle class="coin-ring" cx="248" cy="106" r="37" />
		<text class="amount" x="248" y="117">$25+</text>
		<path class="plus" d="M60 84v16M52 92h16" />
		<path class="plus accent" d="M310 190v14M303 197h14" />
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
	.ring {
		fill: none;
		stroke: var(--bg-ink);
		stroke-width: 2;
		opacity: 0.35;
	}
	.shutter {
		fill: var(--bg-accent);
		stroke: var(--bg-ink);
		stroke-width: 2;
	}
	.sun {
		fill: var(--bg-accent);
		stroke: var(--bg-ink);
		stroke-width: 2;
	}
	.hill {
		fill: var(--bg-card);
		stroke: var(--bg-ink);
		stroke-width: 2;
		stroke-linejoin: round;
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
	.stripe {
		fill: var(--bg-ink);
	}
	.coin {
		fill: var(--bg-accent);
		stroke: var(--bg-ink);
		stroke-width: 2;
	}
	.coin-ring {
		fill: none;
		stroke: var(--bg-ink);
		stroke-width: 1.5;
		opacity: 0.4;
	}
	.amount {
		fill: var(--bg-on-accent);
		font-family: var(--bg-serif);
		font-size: 34px;
		font-weight: 500;
		letter-spacing: -0.03em;
		text-anchor: middle;
	}
	.scanline {
		fill: none;
		stroke: var(--bg-accent);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.cross {
		fill: none;
		stroke: var(--bg-accent);
		stroke-width: 5;
		stroke-linecap: round;
	}
	.flagfill {
		fill: var(--bg-accent);
		stroke: var(--bg-ink);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.lens {
		fill: var(--bg-card);
		stroke: var(--bg-ink);
		stroke-width: 3;
		fill-opacity: 0.55;
	}
	.handle {
		fill: none;
		stroke: var(--bg-ink);
		stroke-width: 8;
		stroke-linecap: round;
	}
	.pan {
		fill: var(--bg-sand);
		stroke: var(--bg-ink);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.label.small {
		font-size: 11px;
	}
	.spark {
		fill: var(--bg-ink);
		opacity: 0.5;
	}
	.spark.accent {
		fill: var(--bg-accent);
		opacity: 1;
	}
	.plus {
		fill: none;
		stroke: var(--bg-ink);
		stroke-width: 2.5;
		stroke-linecap: round;
		opacity: 0.5;
	}
	.plus.accent {
		stroke: var(--bg-accent);
		opacity: 1;
	}
</style>
