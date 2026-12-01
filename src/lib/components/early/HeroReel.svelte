<script lang="ts">
	const PLAYBACK_RATE = 0.8;
	const LOOP_SECONDS = 30;

	let video = $state<HTMLVideoElement>();

	const loop = () => {
		if (video && video.currentTime >= LOOP_SECONDS) video.currentTime = 0;
	};

	$effect(() => {
		if (video) video.playbackRate = PLAYBACK_RATE;
	});

	const highlights = [
		{ art: '/icons/id-card.webp', title: 'Guest ID verification', detail: 'Built in' },
		{ art: '/icons/money-bag.webp', title: 'Up to $150 back', detail: 'For small checkout jobs' },
		{ art: '/icons/key-tag.png', title: 'Hosts decide', detail: 'You approve each request' }
	];
</script>

<div class="stage">
	<div class="screen" aria-hidden="true">
		<video
			bind:this={video}
			src="/videos/hero.mp4"
			poster="/photos/hero.jpg"
			autoplay
			muted
			loop
			playsinline
			preload="metadata"
			ontimeupdate={loop}
		></video>
	</div>
	<ul class="highlights">
		{#each highlights as item (item.title)}
			<li>
				<img src={item.art} alt="" width="48" height="48" />
				<span>
					<strong>{item.title}</strong>
					<small>{item.detail}</small>
				</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.stage {
		position: relative;
		box-sizing: border-box;
		width: 100%;
		overflow: hidden;
		border-radius: 28px;
		aspect-ratio: 16 / 9;
		max-height: 640px;
		background: url('/photos/hero.jpg') center / cover;
	}
	.screen,
	video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.screen::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, transparent 50%, rgba(31, 27, 22, 0.5));
	}
	.highlights {
		position: absolute;
		right: 24px;
		bottom: 24px;
		left: 24px;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 14px 16px;
		border-radius: 20px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		text-align: left;
	}
	img {
		flex: 0 0 auto;
		width: 48px;
		height: 48px;
		object-fit: contain;
	}
	span {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	strong {
		font-size: 15px;
		font-weight: 500;
	}
	small {
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 500;
	}
	@media (prefers-reduced-motion: no-preference) {
		.stage {
			animation: reel-in 1100ms cubic-bezier(0.16, 1, 0.3, 1) 420ms both;
		}
		li {
			animation: card-in 700ms cubic-bezier(0.16, 1, 0.3, 1) both;
		}
		li:nth-child(1) {
			animation-delay: 900ms;
		}
		li:nth-child(2) {
			animation-delay: 1020ms;
		}
		li:nth-child(3) {
			animation-delay: 1140ms;
		}
	}
	@keyframes reel-in {
		from {
			opacity: 0;
			transform: translateY(80px) scale(0.9);
		}
	}
	@keyframes card-in {
		from {
			opacity: 0;
			transform: translateY(24px);
		}
	}

	@media (max-width: 900px) {
		.stage {
			display: flex;
			flex-direction: column;
			justify-content: flex-end;
			aspect-ratio: auto;
			max-height: none;
			min-height: 560px;
		}
		.highlights {
			position: relative;
			inset: auto;
			grid-template-columns: minmax(0, 1fr);
			gap: 8px;
			padding: 16px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		video {
			display: none;
		}
	}
</style>
