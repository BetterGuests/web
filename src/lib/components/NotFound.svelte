<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/brand/index.ts';
	import AsciiVoxel from '#lib/components/AsciiVoxel.svelte';
</script>

<section class="not-found" aria-labelledby="not-found-title">
	<div class="art">
		<AsciiVoxel src="/photos/not-found.png" background="#8a4020" fit="contain" side="left" />
	</div>
	<div class="copy">
		<p class="code" aria-hidden="true">404</p>
		<h1 id="not-found-title">We can't find that page</h1>
		<p class="message">
			The page you're looking for doesn't exist. The link may be broken or mistyped, or the page may
			have been moved or removed.
		</p>
		<div class="actions">
			<Button href={resolve('/')} variant="primary">Go home</Button>
			<Button href={resolve('/help')} variant="secondary">Get help</Button>
		</div>
	</div>
</section>

<style>
	.not-found {
		--nf-orange: #8a4020;
		--nf-ink: #ffffff;
		position: relative;
		display: grid;
		flex: 1;
		min-height: 100dvh;
		overflow: hidden;
		background: var(--nf-orange);
		color: var(--nf-ink);
	}
	.art {
		position: absolute;
		inset: 0;
	}
	.copy {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: 14px;
		width: min(46%, 520px);
		margin-left: auto;
		padding: 48px clamp(24px, 7vw, 112px) 48px 0;
		text-align: left;
	}
	.code {
		margin: 0;
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
		font-size: clamp(72px, 12vw, 148px);
		font-weight: 700;
		line-height: 0.9;
		letter-spacing: 0.02em;
		color: var(--nf-ink);
	}
	h1 {
		margin: 0;
		font-size: clamp(26px, 3.4vw, 38px);
		line-height: 1.12;
	}
	.message {
		margin: 0;
		font-size: 17px;
		line-height: 1.5;
		color: rgb(255 255 255 / 0.86);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 10px;
	}
	/* Narrow screens: the sign on top, the words underneath. */
	@media (max-aspect-ratio: 11 / 10) {
		.copy {
			align-items: center;
			justify-content: flex-end;
			width: auto;
			margin-left: 0;
			padding: 52dvh var(--bg-page-x, 24px) max(120px, env(safe-area-inset-bottom));
			text-align: center;
		}
		.actions {
			justify-content: center;
		}
	}
</style>
