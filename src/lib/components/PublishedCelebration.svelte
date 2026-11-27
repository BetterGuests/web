<script lang="ts">
	let { photoUrl, headline }: { photoUrl: string; headline: string } = $props();
</script>

<section class="celebration" aria-labelledby="published-title">
	<span class="frame">
		{#if photoUrl}
			<img class="photo" src={photoUrl} alt="Your listing" />
		{:else}
			<img class="house" src="/icons/house.webp" alt="" />
		{/if}
	</span>
	<h1 id="published-title">{headline}</h1>
	<p>Your listing is live. Guests can find it and book it now.</p>
</section>

<style>
	.celebration {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14px;
		padding: 32px 24px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-lift);
		text-align: center;
	}
	.frame {
		display: grid;
		place-items: center;
		width: min(240px, 70%);
		aspect-ratio: 1;
		margin-bottom: 10px;
		overflow: hidden;
		border-radius: 22px;
		background: var(--bg-sunken);
		box-shadow:
			0 0 0 5px var(--bg-on-primary),
			var(--bg-shadow-lift);
		rotate: -2deg;
		transition:
			rotate var(--bg-hover-time, 200ms) var(--bg-hover-ease, ease-out),
			scale var(--bg-hover-time, 200ms) var(--bg-hover-ease, ease-out);
	}
	@media (hover: hover) {
		.celebration:hover .frame {
			rotate: 4deg;
			scale: 1.04;
		}
	}
	.photo {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.house {
		width: 56%;
		height: 56%;
		object-fit: contain;
	}
	h1 {
		margin: 0;
		font-size: clamp(24px, 4.5vw, 32px);
		font-weight: 500;
		letter-spacing: -0.05em;
		line-height: 1.1;
		text-wrap: balance;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	@media (prefers-reduced-motion: reduce) {
		.frame {
			transition: none;
		}
	}
</style>
