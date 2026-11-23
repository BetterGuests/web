<script>
	import { Button } from '#lib/brand/index.js';

	/** @type {{image?: string, alt?: string, title: string, message: string, actionLabel?: string, onaction?: () => void, href?: string, hrefLabel?: string, role?: 'alert' | 'status', fill?: boolean}} */
	let {
		image = '/icons/house.webp',
		alt = 'A 3D house',
		title,
		message,
		actionLabel,
		onaction,
		href,
		hrefLabel,
		role = 'status',
		fill = true
	} = $props();
</script>

<section class="state" class:fill {role}>
	<div class="stage">
		<span class="shadow" aria-hidden="true"></span>
		<img class="icon" src={image} {alt} width="320" height="320" draggable="false" />
	</div>
	<h2 class="serif">{title}</h2>
	<p class="message">{message}</p>
	{#if actionLabel || href}
		<div class="actions">
			{#if actionLabel}
				<Button variant="primary" size="lg" onclick={onaction}>{actionLabel}</Button>
			{/if}
			{#if href}
				<Button {href} variant="secondary" size="lg">{hrefLabel}</Button>
			{/if}
		</div>
	{/if}
</section>

<style>
	.state {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 100%;
		padding: 48px 24px;
		text-align: center;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
	}
	.state.fill {
		min-height: max(480px, calc(100dvh - 360px));
	}
	.stage {
		position: relative;
		display: grid;
		place-items: center;
		width: clamp(240px, 32vw, 360px);
		aspect-ratio: 1;
		margin-bottom: 8px;
		cursor: grab;
		-webkit-tap-highlight-color: transparent;
	}
	.stage:active {
		cursor: grabbing;
	}
	.icon {
		position: relative;
		width: 100%;
		height: 100%;
		object-fit: contain;
		mix-blend-mode: multiply;
		transform-origin: 50% 90%;
		transition: scale var(--spring-bouncy-time) var(--spring-bouncy);
		user-select: none;
	}
	.stage:active .icon {
		scale: 0.96;
	}
	.shadow {
		position: absolute;
		bottom: 6%;
		left: 50%;
		width: 52%;
		height: 6%;
		border-radius: 50%;
		background: radial-gradient(closest-side, rgba(31, 27, 22, 0.22), transparent);
		translate: -50% 0;
	}
	.serif {
		margin: 8px 0 12px;
		font-family: var(--bg-serif);
		font-size: clamp(36px, 5vw, 56px);
		font-weight: 400;
		letter-spacing: -0.03em;
		line-height: 1.05;
		text-wrap: balance;
	}
	.message {
		margin: 0;
		max-width: 42ch;
		color: var(--bg-ink-2);
		font-size: 17px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px;
		margin-top: 32px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.icon {
			animation: balance 5.2s ease-in-out infinite;
		}
		.shadow {
			animation: shadow-breathe 5.2s ease-in-out infinite;
		}
		.state {
			animation: bg-fade-in var(--motion-base) var(--ease-out) both;
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.stage:hover .icon {
			animation: wobble 900ms var(--ease-out) both;
			scale: 1.06;
		}
		.stage:hover .shadow {
			animation-play-state: paused;
			opacity: 0.4;
			scale: 0.7;
		}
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
</style>
