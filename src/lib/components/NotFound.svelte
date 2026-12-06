<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/brand/index.ts';
	import AsciiVoxel from '#lib/components/AsciiVoxel.svelte';
</script>

<section class="not-found" aria-labelledby="not-found-title">
	<div class="art">
		<AsciiVoxel src="/photos/hero.jpg" />
	</div>
	<div class="copy">
		<p class="code" aria-hidden="true">404</p>
		<h1 id="not-found-title">This stay checked out</h1>
		<p class="message">
			We couldn't find the page you're looking for. The link may be old, mistyped, or the page may
			have moved.
		</p>
		<div class="actions">
			<Button href={resolve('/')} variant="primary">Go home</Button>
			<Button href={resolve('/help')} variant="secondary">Get help</Button>
		</div>
	</div>
</section>

<style>
	.not-found {
		position: relative;
		display: grid;
		flex: 1;
		min-height: 100dvh;
		overflow: hidden;
		background: rgb(10 11 16);
		color: #fff;
	}
	.art {
		position: absolute;
		inset: 0;
	}
	/* A dark wash behind the words so they stay readable over the picture. */
	.art::after {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(
			ellipse at 50% 55%,
			rgb(10 11 16 / 0.82) 0%,
			rgb(10 11 16 / 0.55) 38%,
			transparent 72%
		);
		pointer-events: none;
	}
	.copy {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 14px;
		max-width: 520px;
		margin: auto;
		padding: 48px var(--bg-page-x, 24px);
		text-align: center;
	}
	.code {
		margin: 0;
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
		font-size: clamp(64px, 14vw, 132px);
		font-weight: 600;
		line-height: 1;
		letter-spacing: 0.04em;
		color: rgb(255 255 255 / 0.92);
		text-shadow:
			0 0 18px rgb(120 180 255 / 0.45),
			2px 0 0 rgb(255 80 60 / 0.35),
			-2px 0 0 rgb(60 160 255 / 0.35);
	}
	h1 {
		margin: 0;
		font-size: clamp(24px, 4vw, 34px);
		line-height: 1.15;
	}
	.message {
		margin: 0;
		font-size: 16px;
		line-height: 1.5;
		color: rgb(255 255 255 / 0.78);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 10px;
		margin-top: 10px;
	}
</style>
