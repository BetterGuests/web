<script lang="ts">
	import Stamp from '#lib/components/Stamp.svelte';

	const WIDTH = 360;
	const HEIGHT = 348;
	const SOURCE_X = 44;
	const HUB_X = 306;
	const HUB_Y = HEIGHT / 2;
	const BEND_X = (SOURCE_X + HUB_X) / 2;

	const id = $props.id();

	const FIRST_Y = 38;
	const ROW_GAP = 68;

	const systems = [
		{ name: 'Hospitable', art: '/icons/app-hospitable.png', fill: '#ffffff' },
		{ name: 'Lodgify', art: '/icons/app-lodgify.png', fill: '#ffffff' },
		{ name: 'Guesty', art: '/icons/app-guesty.png', fill: '#ffffff' },
		{ name: 'OwnerRez', art: '/icons/app-ownerrez.png', fill: '#58ad58' },
		{ name: 'Hostaway', art: '/icons/app-hostaway.png', fill: '#ff7f3f' }
	].map((system, index) => ({ ...system, y: FIRST_Y + index * ROW_GAP }));

	const names = new Intl.ListFormat('en-US').format(systems.map((system) => system.name));

	const beam = (y: number) =>
		`M ${SOURCE_X} ${y} C ${BEND_X} ${y}, ${BEND_X} ${HUB_Y}, ${HUB_X} ${HUB_Y}`;

	const across = (x: number) => `${(x / WIDTH) * 100}%`;
	const down = (y: number) => `${(y / HEIGHT) * 100}%`;
</script>

<div
	class="beams"
	role="img"
	aria-label="Coming soon: listings moving from {names} into Better Guests"
	style:aspect-ratio="{WIDTH} / {HEIGHT}"
>
	<svg viewBox="0 0 {WIDTH} {HEIGHT}" aria-hidden="true">
		<defs>
			<linearGradient
				id="{id}-light"
				gradientUnits="userSpaceOnUse"
				x1={SOURCE_X}
				y1="0"
				x2={HUB_X}
				y2="0"
			>
				<stop offset="0" stop-color="#ffb067" />
				<stop offset="1" stop-color="#ea580c" />
			</linearGradient>
		</defs>
		{#each systems as system, index (system.name)}
			<path class="track" d={beam(system.y)} />
			<path
				class="light"
				d={beam(system.y)}
				pathLength="100"
				stroke="url(#{id}-light)"
				style:--delay="{index * 0.36}s"
			/>
		{/each}
	</svg>
	{#each systems as system (system.name)}
		<span
			class="node source"
			style:left={across(SOURCE_X)}
			style:top={down(system.y)}
			style:background={system.fill}
		>
			<img src={system.art} alt="" width="56" height="56" loading="lazy" />
		</span>
	{/each}
	<span class="node hub" style:left={across(HUB_X)} style:top={down(HUB_Y)}>
		<Stamp size={46} color="#ffffff" />
	</span>
</div>

<style>
	.beams {
		position: relative;
		width: 100%;
		max-width: 420px;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	path {
		fill: none;
		stroke-linecap: round;
	}
	.track {
		stroke: var(--bg-secondary-border);
		stroke-width: 2;
	}
	.light {
		stroke-width: 3;
		stroke-dasharray: 22 200;
		stroke-dashoffset: 22;
		filter: drop-shadow(0 0 6px rgba(234, 88, 12, 0.7));
	}
	.node {
		position: absolute;
		display: flex;
		overflow: hidden;
		border-radius: 24%;
		box-shadow:
			0 1px 2px rgba(0, 0, 0, 0.2),
			0 10px 22px -8px rgba(0, 0, 0, 0.45);
		translate: -50% -50%;
	}
	.node::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: linear-gradient(180deg, rgba(255, 255, 255, 0.32), transparent 46%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.55),
			inset 0 -3px 6px rgba(0, 0, 0, 0.18),
			inset 0 0 0 1px rgba(0, 0, 0, 0.08);
		pointer-events: none;
	}
	.source {
		width: 15.6%;
		aspect-ratio: 1;
	}
	.source img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.hub {
		align-items: center;
		justify-content: center;
		width: 22%;
		aspect-ratio: 1;
		background: radial-gradient(
			120% 160% at 30% 0%,
			#f0701f 0%,
			var(--bg-accent) 55%,
			#c74a08 100%
		);
	}
	@media (prefers-reduced-motion: no-preference) {
		.light {
			animation: beam-travel 2.4s ease-in-out var(--delay) infinite both;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.light {
			display: none;
		}
	}
	@keyframes beam-travel {
		to {
			stroke-dashoffset: -100;
		}
	}
</style>
