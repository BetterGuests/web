<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import type { Game } from '#lib/arcade/game.ts';
	import type { Pad } from '#lib/arcade/rules.ts';

	interface Props {
		/** Starts inside the 404 page's arcade cabinet, which moves this layer around. */
		docked?: boolean;
		/** Taking up the whole window. */
		full?: boolean;
		onloaded?: (ok: boolean) => void;
		onexit?: () => void;
	}

	let { docked = false, full = true, onloaded, onexit }: Props = $props();

	/** How far from the middle of the pad a thumb must be, as a share of its size. */
	const DEAD_ZONE = 0.14;
	const NOTHING: Pad = {
		left: false,
		right: false,
		up: false,
		down: false,
		jump: false,
		attack: false,
		special: false
	};
	const BUTTONS = [
		{ key: 'special', label: 'Special' },
		{ key: 'attack', label: 'Hit' },
		{ key: 'jump', label: 'Jump' }
	] as const;

	let section: HTMLElement;
	let canvas: HTMLCanvasElement;
	let game: Game | undefined;
	let ready = $state(false);
	let fighting = $state(false);
	let muted = $state(false);
	let held = $state<Pad>(NOTHING);

	onMount(() => {
		const leaving = new AbortController();
		const watcher = new ResizeObserver(() => game?.resize());

		async function load() {
			// Only people who land here download the game.
			const { startGame } = await import('#lib/arcade/game.ts');
			const started = await startGame(canvas, {
				docked,
				join: docked ? null : inviteCode(),
				onExit: onexit,
				touch: matchMedia('(pointer: coarse)').matches,
				calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
				onScreen: (screen) => {
					fighting = screen === 'fight' || screen === 'ready';
					if (!fighting) send(NOTHING);
				}
			});
			if (leaving.signal.aborted) {
				started.destroy();
				return;
			}
			game = started;
			watcher.observe(canvas);
			ready = true;
			onloaded?.(true);
		}

		load().catch(() => {
			// Without the game, the plain message stays on screen.
			onloaded?.(false);
		});
		return () => {
			leaving.abort();
			watcher.disconnect();
			game?.destroy();
		};
	});

	export const layer = () => section;
	export const canvasSize = () => ({ w: canvas.offsetWidth, h: canvas.offsetHeight });
	export const frame = (wide: number, tall: number) => game?.frame(wide, tall);

	export function enter() {
		game?.resize();
		game?.enter();
		section.focus({ preventScroll: true });
	}

	export function leave() {
		game?.leave();
	}

	function inviteCode(): string | null {
		const code = new URLSearchParams(location.search).get('join')?.toUpperCase() ?? '';
		return /^[A-Z0-9]{6}$/.test(code) ? code : null;
	}

	function send(next: Partial<Pad>) {
		held = { ...held, ...next };
		game?.touch({ ...held });
	}

	function steer(event: PointerEvent & { currentTarget: HTMLElement }) {
		const box = event.currentTarget.getBoundingClientRect();
		const x = (event.clientX - box.left) / box.width - 0.5;
		const y = (event.clientY - box.top) / box.height - 0.5;
		send({
			left: x < -DEAD_ZONE,
			right: x > DEAD_ZONE,
			up: y < -DEAD_ZONE && -y > Math.abs(x) * 0.45,
			down: y > DEAD_ZONE && y > Math.abs(x)
		});
	}

	function letGo() {
		send({ left: false, right: false, up: false, down: false });
	}

	function toggleSound() {
		muted = !muted;
		game?.setMuted(muted);
	}
</script>

<section
	bind:this={section}
	class="arcade"
	class:ready
	class:full
	class:docked
	inert={!full}
	tabindex="-1"
	aria-label="Lost & Pound"
>
	<div class="copy">
		{#if !docked}
			<h1>Lost &amp; Pound</h1>
		{/if}
		<p class="keys">
			Arrow keys choose your opponent and Enter starts. In a fight, W, A, S and D move, Space jumps,
			J hits and K is your special move. Jump, then hit to ground pound.
		</p>
	</div>
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
	<div class="corner">
		{#if onexit}
			<button type="button" onclick={onexit}>Exit game</button>
		{:else}
			<a href={resolve('/')}>Home</a>
		{/if}
		{#if ready}
			<button type="button" onclick={toggleSound}>{muted ? 'Sound off' : 'Sound on'}</button>
		{/if}
	</div>
	<div class="controls" class:fighting aria-hidden="true">
		<div
			class="pad"
			role="presentation"
			onpointerdown={(event) => {
				event.currentTarget.setPointerCapture(event.pointerId);
				steer(event);
			}}
			onpointermove={(event) => {
				if (event.currentTarget.hasPointerCapture(event.pointerId)) steer(event);
			}}
			onpointerup={letGo}
			onpointercancel={letGo}
		>
			<span class="arrow left" class:on={held.left}></span>
			<span class="arrow right" class:on={held.right}></span>
			<span class="arrow up" class:on={held.up}></span>
			<span class="arrow down" class:on={held.down}></span>
		</div>
		<div class="buttons">
			{#each BUTTONS as button (button.key)}
				<button
					type="button"
					tabindex="-1"
					class={button.key}
					class:on={held[button.key]}
					onpointerdown={(event) => {
						event.currentTarget.setPointerCapture(event.pointerId);
						send({ [button.key]: true });
					}}
					onpointerup={() => {
						send({ [button.key]: false });
					}}
					onpointercancel={() => {
						send({ [button.key]: false });
					}}>{button.label}</button
				>
			{/each}
		</div>
	</div>
	{#if docked}
		<div class="glass"></div>
	{/if}
</section>

<style>
	.arcade {
		--edge: #1c1226;
		--mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
		position: fixed;
		inset: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: #2a1a4f;
		color: #ffffff;
		font-family: var(--mono);
		outline: none;
		touch-action: none;
		-webkit-user-select: none;
		user-select: none;
		-webkit-touch-callout: none;
	}
	.docked {
		inset: 0 auto auto 0;
		z-index: 1;
		transform-origin: 0 0;
		pointer-events: none;
	}
	.docked.full {
		right: 0;
		bottom: 0;
		z-index: 1000;
		pointer-events: auto;
	}
	/* Nothing to show through the cabinet's screen until the game has loaded. */
	.docked:not(.ready) {
		visibility: hidden;
	}
	.docked .corner {
		transition: opacity 300ms ease-out;
	}
	.docked:not(.full) .corner {
		opacity: 0;
	}
	/* The curve of the old tube, which clears as you pass through it. */
	.glass {
		position: absolute;
		inset: 0;
		background: radial-gradient(closest-side, transparent 55%, rgb(12 8 6 / 0.5));
		opacity: 0;
		transition: opacity 700ms ease-out;
		pointer-events: none;
	}
	.docked:not(.full) .glass {
		opacity: 1;
	}
	:global(html:has(.arcade.full)) {
		scrollbar-gutter: auto;
	}
	/* The tab bar would sit on top of the game's buttons. */
	:global(body:has(.arcade.full) .dock) {
		display: none;
	}
	:global(.toast[aria-label='Cookie choices']) {
		transition: opacity 200ms ease-out;
	}
	:global(body:has(.docked.full) .toast[aria-label='Cookie choices']) {
		opacity: 0;
		pointer-events: none;
	}
	/* Keep the cookie notice off the title and the scores. */
	:global(body:has(.arcade.full:not(.docked)) .toast[aria-label='Cookie choices']) {
		bottom: calc(16px + env(safe-area-inset-bottom));
	}
	@media (orientation: landscape) {
		:global(body:has(.arcade.full:not(.docked)) .toast[aria-label='Cookie choices']) {
			top: 6px;
			bottom: auto;
			max-width: calc(100% - 260px);
		}
	}
	canvas {
		display: block;
		flex: 1;
		width: 100%;
		min-height: 0;
		image-rendering: pixelated;
		opacity: 0;
	}
	.ready canvas {
		opacity: 1;
	}
	.copy {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		gap: 12px;
		padding: 24px;
		text-align: center;
	}
	/* Once the game is up it says this itself; keep the words for screen readers. */
	.ready .copy {
		inset: auto;
		width: 1px;
		height: 1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.copy:not(.ready *) .keys {
		display: none;
	}
	h1,
	p {
		margin: 0;
	}
	h1 {
		font-size: 28px;
	}
	.corner {
		position: absolute;
		top: max(10px, env(safe-area-inset-top));
		right: max(12px, env(safe-area-inset-right));
		left: max(12px, env(safe-area-inset-left));
		display: flex;
		justify-content: space-between;
		pointer-events: none;
	}
	.corner > * {
		padding: 12px;
		border: 2px solid var(--edge);
		border-radius: 0;
		background: rgb(28 18 38 / 0.72);
		color: #ffffff;
		font: 700 13px/1 var(--mono);
		text-decoration: none;
		cursor: pointer;
		pointer-events: auto;
	}
	@media (hover: hover) {
		.corner > :hover {
			background: #c24207;
		}
	}
	.controls {
		display: none;
	}
	@media (pointer: coarse) {
		.controls {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 20px max(14px, env(safe-area-inset-right))
				max(32px, calc(env(safe-area-inset-bottom) + 12px)) max(14px, env(safe-area-inset-left));
			border-top: 4px solid var(--edge);
			background: #2b1b3d;
		}
	}
	.pad {
		position: relative;
		flex: none;
		width: 148px;
		height: 148px;
		touch-action: none;
	}
	.arrow {
		position: absolute;
		display: grid;
		place-items: center;
		width: 34%;
		height: 34%;
		border: 3px solid var(--edge);
		background: #5a4272;
		pointer-events: none;
	}
	.arrow::after {
		content: '';
		width: 14px;
		height: 14px;
		background: #d9c2ea;
		clip-path: polygon(50% 10%, 100% 90%, 0 90%);
		rotate: var(--turn, 0deg);
	}
	.arrow.on {
		background: #f55d0a;
	}
	.up {
		top: 0;
		left: 33%;
	}
	.down {
		--turn: 180deg;
		bottom: 0;
		left: 33%;
	}
	.left {
		--turn: -90deg;
		top: 33%;
		left: 0;
	}
	.right {
		--turn: 90deg;
		top: 33%;
		right: 0;
	}
	.buttons {
		position: relative;
		flex: none;
		width: 160px;
		height: 148px;
	}
	.buttons button {
		position: absolute;
		width: 74px;
		height: 74px;
		padding: 0;
		border: 3px solid var(--edge);
		border-radius: 50%;
		background: var(--tone);
		box-shadow: 0 5px 0 var(--edge);
		color: #ffffff;
		font: 700 13px/1 var(--mono);
		touch-action: none;
	}
	.buttons .attack {
		--tone: #d94a08;
		top: 0;
		right: 0;
	}
	.buttons .special {
		--tone: #8a3a9c;
		top: 0;
		left: 0;
	}
	.buttons .jump {
		--tone: #2a6fb5;
		bottom: 0;
		left: 43px;
	}
	.buttons .on {
		box-shadow: 0 1px 0 var(--edge);
		filter: brightness(1.25);
		translate: 0 4px;
	}
	/* Sideways phones: the buttons float over the corners, only during a fight. */
	@media (pointer: coarse) and (orientation: landscape) {
		.controls {
			position: absolute;
			inset: auto 0 0;
			visibility: hidden;
			border: 0;
			background: none;
			opacity: 0.72;
			pointer-events: none;
		}
		.controls.fighting {
			visibility: visible;
		}
		.fighting .pad,
		.fighting .buttons button {
			pointer-events: auto;
		}
	}
</style>
