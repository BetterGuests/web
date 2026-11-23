<script lang="ts">
	interface Props {
		name: 'verify' | 'tasks' | 'review' | 'refund';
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
