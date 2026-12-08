<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { dockPose, moveTo, pageZoom, type DockedGame, type Pose } from '#lib/arcade/dock.ts';
	import { Button } from '#lib/brand/index.ts';
	import ArcadeCabinet from '#lib/components/ArcadeCabinet.svelte';
	import ArcadeGame from '#lib/components/ArcadeGame.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';

	/**
	 * The same move a listing makes when it grows out of its card, but slower and with the whole
	 * page coming along. Speeds up into the screen and lands softly.
	 */
	const ENTER = { duration: 1150, easing: 'cubic-bezier(0.6, 0, 0.16, 1)' };
	const LEAVE = { duration: 950, easing: 'cubic-bezier(0.6, 0, 0.16, 1)' };
	const FADE = { duration: 160, easing: 'ease-out' };
	const SCREEN_RADIUS = 10;
	/** The picture stays behind the cabinet's glass until this far in, then opens out. */
	const OPEN_AT = 0.55;
	const FULL = 'inset(0px 0px 0px 0px round 0px)';

	let root: HTMLElement;
	let scene: HTMLElement;
	let screen = $state<HTMLElement>();
	let button = $state<HTMLButtonElement>();
	let game: DockedGame;
	let stage = $state<'docked' | 'entering' | 'inside' | 'leaving'>('docked');
	let loading = $state<'waiting' | 'ready' | 'failed'>('waiting');
	let wanted = false;

	/** The layer keeps its full-window size even while it looks small. */
	function poseFrom(origin: { x: number; y: number }, height: number): Pose | null {
		const layer = game.layer();
		if (!screen) return null;
		const size = { w: document.documentElement.clientWidth, h: height };
		layer.style.width = `${size.w}px`;
		layer.style.height = `${size.h}px`;
		const box = screen.getBoundingClientRect();
		const hole = { x: box.x - origin.x, y: box.y - origin.y, w: box.width, h: box.height };
		const pose = dockPose(hole, game.canvasSize(), size, SCREEN_RADIUS);
		game.frame(pose.wide, pose.tall);
		return pose;
	}

	let dockedFor = { wide: 0, tall: 0 };

	function dock() {
		if (stage !== 'docked') return;
		// Phones change the window height as their toolbar hides; that needn't redraw the game.
		const wide = document.documentElement.clientWidth;
		if (wide !== dockedFor.wide) dockedFor = { wide, tall: window.innerHeight };
		const pose = poseFrom(root.getBoundingClientRect(), dockedFor.tall);
		if (!pose) return;
		const { style } = game.layer();
		style.position = 'absolute';
		style.transform = moveTo(pose.x, pose.y, pose.scale);
		style.clipPath = pose.clip;
	}

	async function travel(inward: boolean) {
		const layer = game.layer();
		layer.style.position = 'fixed';
		const pose = poseFrom({ x: 0, y: 0 }, window.innerHeight);
		if (!pose) return;
		const small = { transform: moveTo(pose.x, pose.y, pose.scale), clipPath: pose.clip };
		const full = { transform: moveTo(0, 0, 1), clipPath: FULL };
		const held = { clipPath: pose.clip, offset: inward ? OPEN_AT : 1 - OPEN_AT };
		const near = { transform: pageZoom(pose, scene.getBoundingClientRect()) };
		const far = { transform: moveTo(0, 0, 1) };
		const timing = { ...(inward ? ENTER : LEAVE), fill: 'both' } as const;
		const moves = prefersReducedMotion()
			? [layer.animate([{ opacity: 0, ...(inward ? full : small) }, inward ? full : small], FADE)]
			: [
					layer.animate(inward ? [small, held, full] : [full, held, small], timing),
					scene.animate(inward ? [far, near] : [near, far], timing)
				];
		await Promise.all(moves.map((move) => move.finished));
		// Rest on plain styles, so nothing is left scaled under the game.
		Object.assign(layer.style, inward ? { transform: 'none', clipPath: 'none' } : small);
		for (const move of moves) move.cancel();
	}

	async function play() {
		if (stage !== 'docked' || loading === 'failed') return;
		if (loading === 'waiting') {
			wanted = true;
			return;
		}
		stage = 'entering';
		document.documentElement.style.overflow = 'hidden';
		await tick();
		game.enter();
		await travel(true);
		Object.assign(game.layer().style, { width: '', height: '' });
		stage = 'inside';
	}

	async function leave() {
		if (stage !== 'inside') return;
		stage = 'leaving';
		game.leave();
		await tick();
		await travel(false);
		stage = 'docked';
		document.documentElement.style.overflow = '';
		dock();
		await tick();
		button?.focus({ preventScroll: true });
	}

	function loaded(ok: boolean) {
		loading = ok ? 'ready' : 'failed';
		dock();
		if (ok && wanted) void play();
	}

	onMount(() => {
		const watcher = new ResizeObserver(dock);
		watcher.observe(root);
		if (screen) watcher.observe(screen);
		return () => {
			watcher.disconnect();
			document.documentElement.style.overflow = '';
		};
	});
</script>

<div class="lost" bind:this={root}>
	<div class="scene" class:away={stage === 'inside'} inert={stage !== 'docked'} bind:this={scene}>
		<SiteBarSlot />
		<main>
			<div class="copy">
				<p class="code">404</p>
				<h1>We can't find that page</h1>
				<p class="message">
					The link may be broken, or the page may have moved. Head home, or play a round while
					you're here.
				</p>
				<div class="actions">
					<Button href={resolve('/')} variant="primary" size="lg">Go home</Button>
					{#if loading !== 'failed'}
						<Button variant="secondary" size="lg" onclick={play}>Play the game</Button>
					{/if}
				</div>
			</div>
			<div class="machine">
				<ArcadeCabinet
					bind:screen
					bind:button
					disabled={loading === 'failed'}
					onplay={() => void play()}
				/>
			</div>
		</main>
		<Footer />
	</div>
	<ArcadeGame
		bind:this={game}
		docked
		full={stage === 'entering' || stage === 'inside'}
		onloaded={loaded}
		onexit={() => void leave()}
	/>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.lost {
		position: relative;
		overflow: clip;
	}
	.scene {
		transform-origin: 0 0;
	}
	.away {
		visibility: hidden;
	}
	main {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: clamp(32px, 6vw, 96px);
		box-sizing: border-box;
		max-width: calc(var(--bg-detail-max) + 2 * var(--bg-page-x));
		min-height: calc(100dvh - 88px);
		margin: 0 auto;
		padding: 16px var(--bg-page-x) 48px;
	}
	.machine {
		width: min(38vw, 420px, calc((100dvh - 150px) * 0.656));
		min-width: 260px;
	}
	.copy {
		max-width: 460px;
	}
	.code {
		margin: 0 0 12px;
		color: var(--bg-accent);
		font-size: 20px;
		font-weight: 500;
	}
	h1 {
		margin: 0;
		font-size: clamp(34px, 4.4vw, 56px);
		font-weight: 500;
		letter-spacing: -0.05em;
		line-height: 1.04;
		text-wrap: balance;
	}
	.message {
		margin: 18px 0 0;
		color: var(--bg-ink-2);
		font-size: 17px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin-top: 28px;
	}
	@media (max-width: 720px) {
		main {
			grid-template-columns: minmax(0, 1fr);
			justify-items: center;
			gap: 28px;
			min-height: 0;
			padding-top: 20px;
			text-align: center;
		}
		.machine {
			width: min(78vw, 320px);
		}
		.message {
			margin-top: 12px;
			font-size: 16px;
		}
		.actions {
			justify-content: center;
			margin-top: 20px;
		}
	}
</style>
