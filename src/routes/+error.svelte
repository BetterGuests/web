<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/brand/index.ts';
	import Logo from '#lib/components/Logo.svelte';
	import { errorKind } from '#lib/content/errorKinds.ts';

	const kind = $derived(errorKind(page.status, page.error?.offline === true));
	const detail = $derived(page.error?.message ?? '');
	const showDetail = $derived(
		kind.family === 'server' && !kind.offline && detail && detail !== 'Internal Error'
	);

	function retry() {
		window.location.reload();
	}
</script>

<svelte:head>
	<title>{kind.offline ? '' : `${page.status} · `}{kind.title} · Better Guests</title>
</svelte:head>

<main class="wrap" data-family={kind.family}>
	<Logo />

	<section class="card">
		<div class="stage">
			<span class="shadow" aria-hidden="true"></span>
			<img
				class="icon"
				src={kind.image}
				alt={kind.alt}
				width="220"
				height="220"
				draggable="false"
			/>
		</div>
		{#if !kind.offline}
			<p class="code">{page.status}</p>
		{/if}
		<h1>{kind.title}</h1>
		<p class="message">{kind.message}</p>
		{#if showDetail}
			<p class="detail">{detail}</p>
		{/if}
		<div class="actions">
			<Button href={resolve('/')} variant="primary" size="md">Back to home</Button>
			{#if kind.retry}
				<Button variant="secondary" size="md" onclick={retry}>Try again</Button>
			{/if}
		</div>
	</section>
</main>

<style>
	.wrap {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		min-height: 100dvh;
		padding: 24px 16px calc(120px + env(safe-area-inset-bottom));
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
	}
	.card {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		max-width: 480px;
		text-align: center;
	}
	.stage {
		position: relative;
		display: grid;
		place-items: center;
		width: 240px;
		height: 240px;
		margin-bottom: 8px;
		cursor: grab;
		-webkit-tap-highlight-color: transparent;
	}
	.icon {
		position: relative;
		width: 220px;
		height: 220px;
		object-fit: contain;
		mix-blend-mode: multiply;
		transform-origin: 50% 90%;
		animation: balance 5.2s ease-in-out infinite;
		transition: scale var(--spring-bouncy-time) var(--spring-bouncy);
		user-select: none;
	}
	.shadow {
		position: absolute;
		bottom: 14px;
		left: 50%;
		width: 130px;
		height: 18px;
		border-radius: 50%;
		background: radial-gradient(closest-side, rgba(31, 27, 22, 0.22), transparent);
		translate: -50% 0;
		animation: shadow-breathe 5.2s ease-in-out infinite;
	}
	.stage:active {
		cursor: grabbing;
	}
	.stage:active .icon {
		scale: 0.96;
	}
	@keyframes balance {
		0%,
		100% {
			transform: translateY(0) rotate(-2.5deg);
		}
		50% {
			transform: translateY(-12px) rotate(2.5deg);
		}
	}
	@keyframes shadow-breathe {
		0%,
		100% {
			opacity: 0.9;
			scale: 1;
		}
		50% {
			opacity: 0.55;
			scale: 0.82;
		}
	}
	@keyframes wobble {
		0% {
			transform: translateY(-6px) rotate(0deg);
		}
		25% {
			transform: translateY(-18px) rotate(-9deg);
		}
		55% {
			transform: translateY(-14px) rotate(7deg);
		}
		80% {
			transform: translateY(-16px) rotate(-3deg);
		}
		100% {
			transform: translateY(-14px) rotate(0deg);
		}
	}
	.code {
		margin: 0;
		font-size: 14px;
		font-weight: 600;
		letter-spacing: 0.14em;
		color: var(--bg-ink-3);
	}
	h1 {
		margin: 8px 0 12px;
		font-family: var(--bg-sans);
		letter-spacing: -0.06em;
		font-size: clamp(32px, 6vw, 44px);
		font-weight: 500;
		line-height: 1.1;
		text-wrap: balance;
	}
	.message {
		margin: 0;
		max-width: 38ch;
		font-size: 16px;
		line-height: 1.5;
		color: var(--bg-ink-2);
		text-wrap: pretty;
	}
	.detail {
		margin: 16px 0 0;
		padding: 8px 14px;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-sunken);
		font-size: 13px;
		color: var(--bg-ink-2);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px;
		margin-top: 32px;
	}
	@media (hover: hover) {
		.stage:hover .icon {
			animation: wobble 900ms var(--ease-out) both;
			scale: 1.06;
		}
		.stage:hover ~ .code {
			color: var(--bg-ink);
		}
		.stage:hover .shadow {
			animation-play-state: paused;
			opacity: 0.4;
			scale: 0.7;
		}
	}
	@media (prefers-color-scheme: dark) {
		.stage {
			isolation: isolate;
			border-radius: 50%;
			background: #fbf8f2;
			box-shadow: var(--bg-shadow-raised);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.icon,
		.shadow {
			animation: none;
		}
		.stage:hover .icon {
			animation: none;
		}
	}
</style>
