<script lang="ts">
	import { amenityIconPath } from '#lib/stays/amenityIcons.ts';

	interface Shape {
		t: string;
		d?: string;
		cx?: number;
		cy?: number;
		r?: number;
		x?: number;
		y?: number;
		w?: number;
		h?: number;
		rx?: number;
		m?: boolean;
		fill?: boolean;
	}

	interface Props {
		name: string;
		size?: number | 'lh';
		filled?: boolean;
	}

	const ROUND: Record<string, Shape[]> = {
		search: [
			{ t: 'circle', cx: 11, cy: 11, r: 6.5, m: true },
			{ t: 'path', d: 'M20 20l-4.2-4.2', m: true }
		],
		heart: [
			{
				t: 'path',
				d: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
				m: true
			}
		],
		more: [
			{ t: 'circle', cx: 5, cy: 12, r: 1.9, fill: true },
			{ t: 'circle', cx: 12, cy: 12, r: 1.9, fill: true },
			{ t: 'circle', cx: 19, cy: 12, r: 1.9, fill: true }
		],
		eye: [
			{ t: 'path', d: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z' },
			{ t: 'circle', cx: 12, cy: 12, r: 3, m: true }
		],
		pencil: [{ t: 'path', d: 'M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 3L8.5 19z M14 6.5l3 3' }],
		flag: [{ t: 'path', d: 'M6 21V4.5M6 5h11.5l-2.3 4 2.3 4H6', m: true }],
		trash: [{ t: 'path', d: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10 11v5M14 11v5' }],
		copy: [
			{ t: 'rect', x: 8.5, y: 8.5, w: 11, h: 11, rx: 2.5, m: true },
			{
				t: 'path',
				d: 'M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5'
			}
		],
		bookmark: [{ t: 'path', d: 'M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z', m: true }],
		share: [
			{ t: 'path', d: 'M5 13v6h14v-6' },
			{ t: 'path', d: 'M12 15V4', m: true },
			{ t: 'path', d: 'M8 8l4-4 4 4', m: true }
		],
		arrow: [
			{ t: 'path', d: 'M7 17L17 7', m: true },
			{ t: 'path', d: 'M9 7h8v8', m: true }
		],
		star: [
			{
				t: 'path',
				d: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
				m: true
			}
		],
		guests: [
			{ t: 'circle', cx: 9, cy: 8.5, r: 3.2 },
			{ t: 'path', d: 'M3 19c.9-3 3.2-4.4 6-4.4s5.1 1.4 6 4.4' },
			{ t: 'path', d: 'M16 5.5a3 3 0 0 1 0 6M18 14.8c1.6.6 2.6 2 3 4.2', m: true }
		],
		bed: [
			{ t: 'path', d: 'M3 18V8M21 18v-5H3M3 13h18' },
			{ t: 'path', d: 'M6 13v-3h5v3', m: true }
		],
		bath: [
			{ t: 'path', d: 'M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM7 19l-1 2M17 19l1 2' },
			{ t: 'path', d: 'M6 12V6a2 2 0 0 1 4 0', m: true }
		],
		map: [
			{ t: 'path', d: 'M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20z', m: true },
			{ t: 'path', d: 'M9 4v13.5M15 6.5V20', m: true }
		],
		pin: [
			{ t: 'path', d: 'M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z', m: true },
			{ t: 'circle', cx: 12, cy: 10, r: 2, m: true }
		],
		check: [{ t: 'path', d: 'M5 12.5l4.5 4.5L19 7.5', m: true }],
		plus: [
			{ t: 'path', d: 'M12 5v14', m: true },
			{ t: 'path', d: 'M5 12h14', m: true }
		],
		image: [
			{ t: 'rect', x: 3.5, y: 4.5, w: 17, h: 15, rx: 3 },
			{ t: 'circle', cx: 9, cy: 10, r: 1.6, m: true },
			{ t: 'path', d: 'M4.5 17.5l5-5 3.5 3.5 3-3 4 4', m: true }
		],
		sticker: [
			{ t: 'circle', cx: 12, cy: 12, r: 8.5 },
			{ t: 'path', d: 'M8.5 14c.8 1.4 2 2.1 3.5 2.1s2.7-.7 3.5-2.1', m: true },
			{ t: 'circle', cx: 9, cy: 9.8, r: 1, fill: true },
			{ t: 'circle', cx: 15, cy: 9.8, r: 1, fill: true }
		],
		upload: [
			{ t: 'path', d: 'M12 15V4.5M7.5 9L12 4.5 16.5 9', m: true },
			{ t: 'path', d: 'M4.5 14.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3' }
		],
		gamepad: [
			{
				t: 'path',
				d: 'M7.5 7h9a4.5 4.5 0 0 1 4.4 3.6l1 4.8a2.3 2.3 0 0 1-4 2L15.5 15h-7L6.1 17.4a2.3 2.3 0 0 1-4-2l1-4.8A4.5 4.5 0 0 1 7.5 7z'
			},
			{ t: 'path', d: 'M8 9.2v3.6M6.2 11h3.6', m: true },
			{ t: 'circle', cx: 16, cy: 11, r: 1.1, fill: true }
		],
		play: [{ t: 'path', d: 'M8 5.5v13l10-6.5z', m: true }],
		close: [
			{ t: 'path', d: 'M6 6l12 12', m: true },
			{ t: 'path', d: 'M18 6L6 18', m: true }
		],
		cal: [
			{
				t: 'path',
				d: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16'
			},
			{ t: 'path', d: 'M9 3v4M15 3v4', m: true }
		],
		mail: [
			{ t: 'rect', x: 3.5, y: 5.5, w: 17, h: 13, rx: 2.5, m: true },
			{ t: 'path', d: 'M4 7.5l8 6 8-6' }
		],
		phone: [
			{ t: 'rect', x: 6.5, y: 3, w: 11, h: 18, rx: 2.5, m: true },
			{ t: 'path', d: 'M10.5 18h3' }
		],
		chat: [{ t: 'path', d: 'M4 5h16v11H9l-5 4z', m: true }],
		back: [{ t: 'path', d: 'M15 5l-7 7 7 7', m: true }],
		sliders: [
			{ t: 'path', d: 'M4 8h9M17 8h3M4 16h3M11 16h9' },
			{ t: 'circle', cx: 15, cy: 8, r: 2 },
			{ t: 'circle', cx: 9, cy: 16, r: 2 }
		],
		chevron: [{ t: 'path', d: 'M9 5l7 7-7 7', m: true }],
		grid: [{ t: 'path', d: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' }],
		key: [
			{ t: 'circle', cx: 8, cy: 12, r: 4, m: true },
			{ t: 'path', d: 'M12 12h9M18 12v3M21 12v2', m: true }
		],
		coin: [
			{ t: 'circle', cx: 12, cy: 12, r: 9 },
			{
				t: 'path',
				d: 'M12 7v10M15 9.5c0-1-1.3-1.5-3-1.5s-3 .7-3 1.9c0 3 6 1.4 6 4.2 0 1.2-1.3 1.9-3 1.9s-3-.5-3-1.5'
			}
		],
		profile: [
			{ t: 'circle', cx: 12, cy: 8.5, r: 3.5, m: true },
			{ t: 'path', d: 'M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5' }
		],
		menu: [{ t: 'path', d: 'M4 7h16M4 12h16M4 17h16', m: true }],
		cube: [{ t: 'path', d: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9' }],
		locate: [
			{ t: 'circle', cx: 12, cy: 12, r: 4 },
			{ t: 'path', d: 'M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3' }
		],
		card: [
			{ t: 'rect', x: 3, y: 5.5, w: 18, h: 13, rx: 2.5, m: true },
			{ t: 'path', d: 'M3 10h18M7 14.5h4' }
		],
		bell: [
			{ t: 'path', d: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z', m: true },
			{ t: 'path', d: 'M10 21h4', m: true }
		],
		gear: [
			{ t: 'circle', cx: 12, cy: 12, r: 3, m: true },
			{
				t: 'path',
				d: 'M12 3l1.6 2.2 2.7-.6.9 2.6 2.6.9-.6 2.7L21 12l-2.2 1.6.6 2.7-2.6.9-.9 2.6-2.7-.6L12 21l-1.6-2.2-2.7.6-.9-2.6-2.6-.9.6-2.7L3 12l2.2-1.6-.6-2.7 2.6-.9.9-2.6 2.7.6z',
				m: true
			}
		],
		globe: [
			{ t: 'circle', cx: 12, cy: 12, r: 9 },
			{
				t: 'path',
				d: 'M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z',
				m: true
			}
		],
		help: [
			{ t: 'circle', cx: 12, cy: 12, r: 9 },
			{ t: 'path', d: 'M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8', m: true },
			{ t: 'path', d: 'M12 16.8v.2', m: true }
		]
	};

	const UTILITY: Record<string, Shape[]> = {
		wifi: [
			{ t: 'path', d: 'M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0' },
			{ t: 'rect', x: 11, y: 18.5, w: 2, h: 2, fill: true }
		],
		parking: [
			{ t: 'rect', x: 3, y: 3, w: 18, h: 18, rx: 3 },
			{ t: 'path', d: 'M9 17V7h4a3 3 0 0 1 0 6H9' }
		],
		pool: [
			{
				t: 'path',
				d: 'M8 15V4M16 15V4M8 8h8M8 12h8M3 19c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1'
			}
		],
		pets: [
			{ t: 'rect', x: 4, y: 8, w: 3, h: 4, rx: 1.5 },
			{ t: 'rect', x: 8.5, y: 4, w: 3, h: 4, rx: 1.5 },
			{ t: 'rect', x: 12.5, y: 4, w: 3, h: 4, rx: 1.5 },
			{ t: 'rect', x: 17, y: 8, w: 3, h: 4, rx: 1.5 },
			{ t: 'path', d: 'M7 20c0-3.5 2.2-6.5 5-6.5s5 3 5 6.5z' }
		],
		sun: [
			{ t: 'circle', cx: 12, cy: 12, r: 4, m: true },
			{
				t: 'path',
				d: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4',
				m: true
			}
		],
		system: [
			{ t: 'circle', cx: 12, cy: 12, r: 8 },
			{ t: 'path', d: 'M12 4a8 8 0 0 1 0 16z', m: true, fill: true }
		],
		warn: [
			{ t: 'path', d: 'M12 4l9 16H3z', m: true },
			{ t: 'path', d: 'M12 10v4.5M12 17.5v.01' }
		],
		logout: [
			{ t: 'path', d: 'M10 4H5v16h5' },
			{ t: 'path', d: 'M21 12H10M17 8l4 4-4 4', m: true }
		],
		briefcase: [
			{ t: 'rect', x: 3, y: 7, w: 18, h: 13, rx: 2 },
			{ t: 'path', d: 'M9 7V5h6v2M3 13h18' }
		],
		shield: [{ t: 'path', d: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM9 12l2.2 2.2L15.5 10' }],
		moon: [{ t: 'path', d: 'M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a8.6 8.6 0 0 0 10.7 10.7z', m: true }],
		quiet: [{ t: 'path', d: 'M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6' }],
		idscan: [
			{ t: 'path', d: 'M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4', m: true },
			{ t: 'rect', x: 7, y: 8, w: 10, h: 8, rx: 1, m: true }
		],
		area: [{ t: 'path', d: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5' }],
		house: [
			{ t: 'path', d: 'M4 11l8-7 8 7' },
			{ t: 'path', d: 'M6 9.5V20h12V9.5M10 20v-5h4v5', m: true }
		],
		door: [
			{ t: 'path', d: 'M6 21V4h12v17M3.5 21h17' },
			{ t: 'path', d: 'M14.5 12.5v.01', m: true }
		],
		keypad: [
			{ t: 'rect', x: 5, y: 3, w: 14, h: 18, rx: 3 },
			{ t: 'path', d: 'M9 8v.01M12 8v.01M15 8v.01M9 12v.01M12 12v.01M15 12v.01M12 16v.01', m: true }
		],
		steps: [
			{ t: 'path', d: 'M4 6.5l1.5 1.5L8 5M4 16.5L5.5 18 8 15', m: true },
			{ t: 'path', d: 'M11.5 7H20M11.5 17H20' }
		],
		checkin: [{ t: 'path', d: 'M14 4h6v16h-6M3 12h11M10 8l4 4-4 4' }],
		checkout: [{ t: 'path', d: 'M10 4H4v16h6M21 12H10M17 8l4 4-4 4' }],
		beach: [
			{ t: 'path', d: 'M12 4a9 9 0 0 1 9 8H3a9 9 0 0 1 9-8z', m: true },
			{ t: 'path', d: 'M12 12v8M4 20h16', m: true }
		],
		shopping: [
			{ t: 'path', d: 'M4 4h8l8 8-8 8-8-8z', m: true },
			{ t: 'path', d: 'M8.5 8.5h.01', m: true }
		],
		transit: [
			{ t: 'path', d: 'M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12H6z', m: true },
			{ t: 'path', d: 'M6 11h12M9 14h.01M15 14h.01M8 17l-1 3M16 17l1 3', m: true }
		],
		attraction: [{ t: 'path', d: 'M4 9l8-5 8 5M5 20h14M7 10v7M12 10v7M17 10v7', m: true }],
		restaurant: [
			{ t: 'path', d: 'M6 3v5a2.5 2.5 0 0 0 5 0V3M8.5 11v10', m: true },
			{ t: 'path', d: 'M17 21V3c-2.4 1.6-3.5 4-3.5 7 0 1.6 1.2 2.6 3.5 2.6' }
		],
		coffee: [
			{
				t: 'path',
				d: 'M4.5 9.5h11.5v3.5a5.5 5.5 0 0 1-5.5 5.5h-.5A5.5 5.5 0 0 1 4.5 13z',
				m: true
			},
			{ t: 'path', d: 'M16 10.5h1.5a2.5 2.5 0 0 1 0 5H15.5' },
			{ t: 'path', d: 'M8 3.5v2M11.5 3.5v2' }
		],
		drinks: [
			{ t: 'path', d: 'M4.5 5h15L12 13z', m: true },
			{ t: 'path', d: 'M12 13v7.5M8 20.5h8' }
		],
		groceries: [
			{ t: 'path', d: 'M5.5 8.5h13l-1 11.5h-11z', m: true },
			{ t: 'path', d: 'M9 8.5V7a3 3 0 0 1 6 0v1.5' }
		],
		pharmacy: [
			{ t: 'circle', cx: 12, cy: 12, r: 9 },
			{ t: 'path', d: 'M12 7.5v9M7.5 12h9', m: true }
		],
		gas: [
			{ t: 'path', d: 'M5 20.5V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15.5M3.5 20.5h12', m: true },
			{ t: 'path', d: 'M7.5 8.5h3.5' },
			{ t: 'path', d: 'M14 9.5h2a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 0 3 0V9.2L18.2 7' }
		],
		trophy: [
			{ t: 'path', d: 'M7.5 4h9v6a4.5 4.5 0 0 1-9 0z', m: true },
			{ t: 'path', d: 'M7.5 6H4.5v1.5a3 3 0 0 0 3 3M16.5 6h3v1.5a3 3 0 0 1-3 3' },
			{ t: 'path', d: 'M12 14.5V20M8.5 20h7' }
		]
	};

	let { name, size = 20, filled = false }: Props = $props();

	const dimension = $derived(size === 'lh' ? '1lh' : size);

	const utility = $derived(name in UTILITY);
	const amenityPath = $derived(amenityIconPath(name));
	const shapes = $derived<Shape[]>(
		amenityPath ? [{ t: 'path', d: amenityPath }] : ((utility ? UTILITY[name] : ROUND[name]) ?? [])
	);
</script>

<svg
	class="icon icon-{name}"
	width={dimension}
	height={dimension}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width={utility ? 2 : 1.5}
	stroke-linecap={utility ? 'square' : 'round'}
	stroke-linejoin={utility ? 'miter' : 'round'}
	aria-hidden="true"
>
	{#each shapes as shape, index (index)}
		{#if shape.t === 'path'}
			<path
				class:m={shape.m}
				d={shape.d}
				fill={shape.fill || (filled && shape.m) ? 'currentColor' : 'none'}
			/>
		{:else if shape.t === 'circle'}
			<circle
				class:m={shape.m}
				cx={shape.cx}
				cy={shape.cy}
				r={shape.r}
				fill={shape.fill ? 'currentColor' : 'none'}
				stroke={shape.fill ? 'none' : 'currentColor'}
			/>
		{:else}
			<rect
				x={shape.x}
				y={shape.y}
				width={shape.w}
				height={shape.h}
				rx={shape.rx}
				fill={shape.fill ? 'currentColor' : 'none'}
				stroke={shape.fill ? 'none' : 'currentColor'}
			/>
		{/if}
	{/each}
</svg>

<style>
	.icon {
		flex: 0 0 auto;
		overflow: visible;
	}
	.icon-moon {
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	@media (prefers-reduced-motion: no-preference) {
		.icon {
			--spring: linear(
				0,
				0.009,
				0.035 2.1%,
				0.141 4.4%,
				0.723 12.9%,
				0.938 16.7%,
				1.017 19.4%,
				1.067,
				1.099 24.3%,
				1.108 26%,
				1.1 28.2%,
				1.067 31.3%,
				0.992 39.1%,
				0.981 43.1%,
				0.985 49.7%,
				1 61.4%,
				1
			);
		}
		.m {
			transform-box: fill-box;
			transform-origin: center;
			transition: transform 0.45s var(--spring);
		}
		:global(:is(button, a):hover) .icon-share .m {
			transform: translateY(-2.5px);
		}
		:global(:is(button, a):hover) :is(.icon-heart, .icon-bookmark) .m {
			transform: scale(1.18);
		}
		:global(:is(button, a):hover) .icon-arrow .m {
			transform: translate(2.5px, -2.5px);
		}
		:global(:is(button, a):hover) .icon-search .m {
			transform: translate(-1px, -1px) rotate(-12deg);
		}
		:global(:is(button, a):hover) .icon-star .m {
			transform: rotate(72deg);
		}
		:global(:is(button, a):hover) .icon-play .m {
			transform: translateX(2.5px);
		}
		:global(:is(button, a):hover) .icon-check .m {
			transform: scale(1.15) rotate(-6deg);
		}
		.icon {
			transition: transform 0.3s var(--spring);
		}
		.icon-system .m {
			transform-box: view-box;
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-gear .m:nth-child(1) {
			transform: scale(1.3);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-gear .m:nth-child(2) {
			transform: rotate(90deg);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-sun .m:nth-child(1) {
			transform: scale(1.18);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-sun .m:nth-child(2) {
			transform: rotate(45deg) scale(1.08);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-moon .m {
			transform: rotate(-22deg) scale(1.08);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-system .m {
			transform: rotate(180deg);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-logout .m {
			transform: translateX(3px);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-profile .m {
			transform: translateY(-1.5px) scale(1.12);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-idscan .m:nth-child(1) {
			transform: scale(1.14);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-idscan .m:nth-child(2) {
			transform: scale(0.82);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-cal .m {
			transform: translateY(-2px) scale(1.15);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-help .m:nth-child(2) {
			transform: rotate(14deg) scale(1.1);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-help .m:nth-child(3) {
			transform: translateY(-1.5px);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-pin .m {
			animation: pin-hop 0.6s var(--spring);
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-bell .m:nth-child(1) {
			transform-origin: 50% 0;
			animation: bell-ring 0.8s ease-in-out;
		}
		:global(:is(button, a):is(:hover, :focus-visible)) .icon-bell .m:nth-child(2) {
			animation: clapper-swing 0.8s ease-in-out;
		}
	}
	@keyframes pin-hop {
		35% {
			transform: translateY(-4px);
		}
		60% {
			transform: translateY(0) scaleY(0.88);
		}
		80% {
			transform: translateY(-1px);
		}
	}
	@keyframes bell-ring {
		15% {
			transform: rotate(16deg);
		}
		35% {
			transform: rotate(-13deg);
		}
		55% {
			transform: rotate(8deg);
		}
		75% {
			transform: rotate(-4deg);
		}
	}
	@keyframes clapper-swing {
		15% {
			transform: translateX(-2px);
		}
		35% {
			transform: translateX(2px);
		}
		55% {
			transform: translateX(-1px);
		}
		75% {
			transform: translateX(1px);
		}
	}
</style>
