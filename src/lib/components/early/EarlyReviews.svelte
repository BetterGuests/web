<script lang="ts">
	const outcomes = [
		{
			art: '/icons/verified-shield.png',
			title: 'Say yes with confidence',
			detail: 'What past hosts thought of a guest is right there when they ask to stay.'
		},
		{
			art: '/icons/leather-suitcase.png',
			title: 'A good name travels',
			detail: 'Leave a home well and the next host can see it. Your record works for you.'
		},
		{
			art: '/icons/scales.webp',
			title: 'Honest, without payback',
			detail:
				'Neither side reads the other until both are in, or 14 days pass. So people can say what happened.'
		},
		{
			art: '/icons/house.webp',
			title: 'Earned, not typed in',
			detail: 'Every review comes from a completed stay, so it means something.'
		}
	];
</script>

<section id="reviews" class="trust" aria-labelledby="reviews-title">
	<header>
		<p class="eyebrow">Trust</p>
		<h2 id="reviews-title">Trust that builds with every stay</h2>
		<p>Guests earn a name hosts can rely on. Hosts earn one guests can book with.</p>
	</header>

	<ul>
		{#each outcomes as outcome (outcome.title)}
			<li>
				<img src={outcome.art} alt="" width="88" height="88" loading="lazy" />
				<h3>{outcome.title}</h3>
				<p>{outcome.detail}</p>
			</li>
		{/each}
	</ul>
</section>

<style>
	.trust {
		display: flex;
		flex-direction: column;
		gap: 40px;
		scroll-margin-top: 96px;
	}
	header {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		text-align: center;
	}
	.eyebrow {
		padding: 6px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		font-size: 14px;
	}
	h2 {
		max-width: 18ch;
		margin: 0;
		font-size: clamp(30px, 4.4vw, 48px);
		font-weight: 500;
		letter-spacing: -0.05em;
		line-height: 1.08;
		text-wrap: balance;
	}
	h3 {
		margin: 0;
		font-size: 22px;
		font-weight: 600;
		letter-spacing: -0.03em;
		line-height: 1.2;
		text-wrap: balance;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		padding: 28px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	img {
		width: 88px;
		height: 88px;
		object-fit: contain;
	}
	@media (prefers-reduced-motion: no-preference) {
		li,
		img {
			transition:
				translate var(--bg-card-time) var(--bg-card-ease),
				rotate var(--bg-card-time) var(--bg-card-ease),
				box-shadow var(--bg-card-time) var(--bg-card-ease);
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		li:hover {
			translate: 0 -4px;
			box-shadow: var(--bg-shadow-floating);
		}
		li:hover img {
			rotate: -8deg;
		}
	}
	@media (max-width: 900px) {
		ul {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
