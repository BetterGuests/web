<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { REVIEW_CATEGORIES } from '#lib/trips/trips.ts';

	const STARS = [1, 2, 3, 4, 5];
</script>

<section id="reviews" class="reviews" aria-labelledby="reviews-title">
	<header>
		<p class="eyebrow">Reviews</p>
		<h2 id="reviews-title">Better reviews, both ways</h2>
		<p>Hosts review guests. Guests review stays. Only after the stay is done.</p>
	</header>

	<div class="grid">
		<article class="sealed">
			<div class="pair" aria-hidden="true">
				{#each ['Guest', 'Host'] as side (side)}
					<div class="note">
						<strong>{side}</strong>
						<span class="stars">
							{#each STARS as star (star)}
								<Icon name="star" size={14} filled />
							{/each}
						</span>
						<span class="line"></span>
						<span class="line short"></span>
					</div>
				{/each}
			</div>
			<h3>No peeking, no payback</h3>
			<p>Neither side sees the other’s review until both are in, or 14 days pass.</p>
		</article>

		<article>
			<ul>
				{#each REVIEW_CATEGORIES as category (category.key)}
					<li><Icon name="star" size={14} filled />{category.label}</li>
				{/each}
			</ul>
			<h3>More than one number</h3>
			<p>Guests can score each part of a stay, so you can see what was great.</p>
		</article>

		<article class="wide">
			<img src="/icons/chat-bubble.webp" alt="" width="96" height="96" loading="lazy" />
			<div>
				<h3>Know the guest before you say yes</h3>
				<p>
					When someone asks to stay, see how past hosts rated them, what those hosts wrote, and a
					short summary when there is one.
				</p>
			</div>
		</article>
	</div>
</section>

<style>
	.reviews {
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
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px;
	}
	article {
		display: flex;
		flex-direction: column;
		gap: 12px;
		box-sizing: border-box;
		min-width: 0;
		padding: 28px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.wide {
		grid-column: 1 / -1;
		flex-direction: row;
		align-items: center;
		gap: 24px;
	}
	.wide div {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	img {
		flex: 0 0 auto;
		width: 96px;
		height: 96px;
		object-fit: contain;
	}
	.pair {
		display: flex;
		justify-content: center;
		gap: 16px;
		margin-bottom: auto;
		padding: 12px 0 20px;
	}
	.note {
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: 150px;
		padding: 16px;
		border-radius: 18px;
		background: var(--bg-sunken);
		rotate: -4deg;
	}
	.note:last-child {
		rotate: 4deg;
	}
	.stars {
		display: flex;
		gap: 2px;
		color: var(--bg-accent);
	}
	.line {
		height: 8px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink-3);
		filter: blur(2px);
		opacity: 0.45;
	}
	.short {
		width: 60%;
	}
	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin: 0 0 auto;
		padding: 12px 0 20px;
		list-style: none;
	}
	li {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 10px 16px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font-weight: 500;
	}
	li :global(svg) {
		color: var(--bg-accent);
	}
	@media (prefers-reduced-motion: no-preference) {
		.note,
		li {
			transition:
				rotate var(--bg-card-time) var(--bg-card-ease),
				translate var(--bg-card-time) var(--bg-card-ease),
				filter var(--bg-card-time) var(--bg-card-ease);
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.sealed:hover .note {
			rotate: -8deg;
			translate: 0 -6px;
		}
		.sealed:hover .note:last-child {
			rotate: 8deg;
		}
		li:hover {
			translate: 0 -3px;
		}
	}
	@media (max-width: 900px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
		.wide {
			flex-direction: column;
			align-items: flex-start;
		}
	}
</style>
