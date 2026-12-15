import type { StageId } from './stages.ts';

type Pair = readonly [string, string];
type Triple = readonly [string, string, string];
type Quad = readonly [string, string, string, string];

interface Range {
	shape: 'hills' | 'mesas' | 'peaks' | 'towers' | 'flat';
	color: string;
	rim: string;
	size: number;
	seed: number;
	trees?: boolean;
	snow?: boolean;
	lights?: string;
}

export interface Theme {
	sky: readonly string[];
	star: string;
	sun: Triple;
	cloud: Pair;
	water: Quad;
	glint: Pair;
	far: Range;
	near: Range;
	ground: Triple;
	rock: Quad;
	haze: string;
}

export const THEMES: Readonly<Record<StageId, Theme>> = {
	tahoe: {
		sky: ['#2a1a4f', '#4a2268', '#7d2d78', '#b83b70', '#e8584f', '#f98a3c', '#ffbf4d', '#ffe389'],
		star: '#c9a2e0',
		sun: ['#fff6c9', '#ffeb9a', '#ffd166'],
		cloud: ['#8e4a8c', '#f7a27a'],
		water: ['#d9566a', '#94407c', '#5d2f74', '#3a2160'],
		glint: ['#ffd27a', '#f07f5a'],
		far: { shape: 'hills', color: '#8f3a78', rim: '#e0656d', size: 52, seed: 1 },
		near: { shape: 'hills', color: '#47245f', rim: '#7d3674', size: 30, seed: 2, trees: true },
		ground: ['#2f8f55', '#62c95f', '#c6f27a'],
		rock: ['#a2604a', '#83473f', '#633441', '#45253f'],
		haze: 'rgb(74 34 104 / 0.4)'
	},
	canyon: {
		sky: ['#27408f', '#3f62b0', '#6d86c4', '#a9a0bd', '#d9a58f', '#f2b36d', '#ffd083'],
		star: '#a9c0ee',
		sun: ['#fffbe0', '#ffefa8', '#ffd76e'],
		cloud: ['#8c9ad0', '#ffdcb8'],
		water: ['#c76a45', '#a34c38', '#7c3532', '#55242c'],
		glint: ['#e8976a', '#c76a45'],
		far: { shape: 'mesas', color: '#b0533f', rim: '#f09a66', size: 48, seed: 3 },
		near: { shape: 'mesas', color: '#6f2f36', rim: '#b45a45', size: 28, seed: 7 },
		ground: ['#a8552f', '#d98a45', '#ffc578'],
		rock: ['#c0663d', '#9c4a34', '#76332f', '#52222b'],
		haze: 'rgb(120 50 60 / 0.35)'
	},
	newyork: {
		sky: ['#0b0f2e', '#141a45', '#20275e', '#333377', '#53408a', '#7d4d8f', '#b0618a'],
		star: '#8c93d0',
		sun: ['#ffffff', '#e8ecff', '#c6cef2'],
		cloud: ['#3a3f78', '#6a5a94'],
		water: ['#3d3a78', '#2a2a60', '#1c1d48', '#111233'],
		glint: ['#ffe58a', '#7fd8ff'],
		far: {
			shape: 'towers',
			color: '#2d2a62',
			rim: '#5c58a0',
			size: 58,
			seed: 4,
			lights: '#ffd76e'
		},
		near: {
			shape: 'towers',
			color: '#15143a',
			rim: '#34336a',
			size: 34,
			seed: 9,
			lights: '#7fd8ff'
		},
		ground: ['#55526e', '#8a87a6', '#d6d3ea'],
		rock: ['#8a4a45', '#6e3a40', '#512c3a', '#381f32'],
		haze: 'rgb(32 39 94 / 0.35)'
	},
	florida: {
		sky: ['#2f9fd8', '#45b4e0', '#66c8e6', '#8edbe8', '#b9ebe4', '#e3f4d8', '#fff0c4'],
		star: '#8edbe8',
		sun: ['#ffffff', '#fff8c2', '#ffe676'],
		cloud: ['#d4f2f8', '#ffffff'],
		water: ['#4fd6cf', '#25b4bd', '#14889f', '#0e5f80'],
		glint: ['#ffffff', '#b6fff2'],
		far: {
			shape: 'towers',
			color: '#f29bb0',
			rim: '#ffd9df',
			size: 28,
			seed: 5,
			lights: '#fff6c9'
		},
		near: { shape: 'flat', color: '#2f8a6a', rim: '#6cc48c', size: 30, seed: 6 },
		ground: ['#e0b56c', '#f6d58e', '#fff0c0'],
		rock: ['#d49a62', '#b0764f', '#865540', '#5e3a34'],
		haze: 'rgb(60 150 190 / 0.18)'
	},
	alaska: {
		sky: ['#081a33', '#0d2c48', '#12465a', '#1b6a6a', '#2f9478', '#63b894', '#a8d8bc'],
		star: '#9fd8d0',
		sun: ['#ffffff', '#e4fbff', '#bfe9f2'],
		cloud: ['#2f8f80', '#7fe0b0'],
		water: ['#5d9ab4', '#3b7096', '#274f76', '#183456'],
		glint: ['#e4fbff', '#8fd0e0'],
		far: { shape: 'peaks', color: '#4d6f98', rim: '#f4fbff', size: 56, seed: 2, snow: true },
		near: { shape: 'hills', color: '#173a52', rim: '#5d8aa0', size: 24, seed: 8, trees: true },
		ground: ['#a9c6dc', '#dcecf8', '#ffffff'],
		rock: ['#7288a8', '#566a8a', '#3f4e6e', '#2b3450'],
		haze: 'rgb(60 110 150 / 0.3)'
	},
	yellowstone: {
		sky: ['#3a5fae', '#5880c4', '#7aa2d4', '#a0c0dc', '#c6d8d8', '#e8e6c4', '#ffeeb4'],
		star: '#a0c0dc',
		sun: ['#ffffff', '#fff6c9', '#ffe389'],
		cloud: ['#c0d4ea', '#ffffff'],
		water: ['#d9a04a', '#4fa89a', '#2f7488', '#1f4a66'],
		glint: ['#fff0b0', '#8fe0cc'],
		far: { shape: 'peaks', color: '#68789c', rim: '#e8f0f8', size: 44, seed: 5, snow: true },
		near: { shape: 'hills', color: '#2c5648', rim: '#5f8a5c', size: 28, seed: 3, trees: true },
		ground: ['#6f8a38', '#a8ba4c', '#e4e486'],
		rock: ['#c0964e', '#9c7040', '#744e38', '#4e3330'],
		haze: 'rgb(60 90 150 / 0.28)'
	},
	texas: {
		sky: ['#1c1440', '#3c1c58', '#6e2860', '#a8385a', '#dc5444', '#f4803a', '#fcb444'],
		star: '#c9a2e0',
		sun: ['#fff0c4', '#ffc864', '#ff9a40'],
		cloud: ['#6e2860', '#f4803a'],
		water: ['#b85a38', '#8c3c34', '#62282e', '#3c1a28'],
		glint: ['#e08048', '#b85a38'],
		far: { shape: 'mesas', color: '#6a2850', rim: '#dc5444', size: 26, seed: 11 },
		near: { shape: 'flat', color: '#34182f', rim: '#7a3440', size: 40, seed: 4 },
		ground: ['#9a6a30', '#c89844', '#f4cc74'],
		rock: ['#a05a38', '#7e4030', '#5c2c2c', '#3e1e28'],
		haze: 'rgb(80 28 70 / 0.35)'
	}
};
