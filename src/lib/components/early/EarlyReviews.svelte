<script lang="ts">
	const outcomes = [
		{
			art: '/icons/verified-shield.png',
			title: 'Hosts see past host reviews'
		},
		{
			art: '/icons/leather-suitcase.png',
			title: 'Your reviews follow you'
		},
		{
			art: '/icons/scales.webp',
			title: 'Reviews show after both are in, or 14 days'
		},
		{
			art: '/icons/house.webp',
			title: 'Only completed stays are reviewed'
		}
	];
</script>

<section id="reviews" class="trust" aria-labelledby="reviews-title">
	<h2 id="reviews-title">Reviews</h2>

	<ul>
		{#each outcomes as outcome (outcome.title)}
			<li>
				<img src={outcome.art} alt="" width="88" height="88" loading="lazy" />
				<h3>{outcome.title}</h3>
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
	h2 {
		align-self: center;
		max-width: 18ch;
		margin: 0;
		text-align: center;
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
		corner-shape: var(--bg-corner);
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
