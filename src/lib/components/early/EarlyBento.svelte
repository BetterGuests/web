<script lang="ts">
	import { Button, CheckMark } from '#lib/brand/index.ts';
	import ListingGlobe from '#lib/components/early/ListingGlobe.svelte';
	import SystemBeams from '#lib/components/early/SystemBeams.svelte';
	import { BUNDLE_AMOUNT, MAX_BACK } from '#lib/cashback/constants.ts';
	import { CONTACT_SUPPORT } from '#lib/content/contacts.ts';
	import { openHowItWorks } from '#lib/content/howItWorks.svelte.ts';

	interface Props {
		signedIn: boolean;
		onstart: () => void;
	}

	let { signedIn, onstart }: Props = $props();

	const bundles = [
		{ art: '/icons/task-washing-machine.webp', name: 'Kitchen' },
		{ art: '/icons/task-strip-bed.webp', name: 'Beds & towels' },
		{ art: '/icons/task-light-switch.webp', name: 'Lock-up' }
	];

	const verificationSteps = [
		'Photograph your ID',
		'Our team reviews it',
		'Usually done within a day'
	];
</script>

<section id="features" class="features" aria-labelledby="features-title">
	<header class="intro">
		<p class="eyebrow">Features</p>
		<h2 id="features-title">Good guests finally get something for it</h2>
		<p>Trust goes both ways. Here is what you get from day one.</p>
	</header>

	<div class="bento">
		<article class="tile globe">
			<div class="copy">
				<h3>Starting in the United States</h3>
				<p>
					Places are already going up. <span class="with-mouse">Drag the globe to look around.</span
					>
					<span class="with-touch">Press and hold the globe to turn it.</span>
				</p>
			</div>
			<div class="sphere"><ListingGlobe /></div>
		</article>

		<article class="tile cashback">
			<h3>Cash back for checking out well</h3>
			<p>
				Do a few small jobs, snap a photo, and earn up to ${MAX_BACK} per stay, never more than 25% of
				what you pay. If a stay has a cleaning fee, the photos earn that fee back instead.
			</p>
			<ul>
				{#each bundles as bundle (bundle.name)}
					<li>
						<img src={bundle.art} alt="" width="40" height="40" loading="lazy" />
						<span>{bundle.name}</span>
						<strong>+${BUNDLE_AMOUNT}</strong>
					</li>
				{/each}
			</ul>
			<Button
				variant="secondary"
				size="sm"
				onclick={() => {
					openHowItWorks('cashback');
				}}
			>
				How cashback works
			</Button>
		</article>

		<article class="tile verify">
			<img
				class="art"
				src="/icons/verified-shield.png"
				alt=""
				width="96"
				height="96"
				loading="lazy"
			/>
			<h3>Verified once. Welcome everywhere.</h3>
			<ol>
				{#each verificationSteps as step (step)}
					<li><span class="tick"><CheckMark checked /></span>{step}</li>
				{/each}
			</ol>
			<Button
				variant="secondary"
				size="sm"
				onclick={() => {
					openHowItWorks('verification');
				}}
			>
				How verification works
			</Button>
		</article>

		<article class="tile fair">
			<img class="art" src="/icons/scales.webp" alt="" width="96" height="96" loading="lazy" />
			<h3>Clear rules on every photo</h3>
			<p>
				A host who turns down a photo has to say why, within 72 hours of checkout. No answer means
				it counts.
			</p>
			<Button
				variant="secondary"
				size="sm"
				onclick={() => {
					openHowItWorks('disputes');
				}}
			>
				How photo decisions work
			</Button>
		</article>

		<article class="tile systems">
			<div class="copy">
				<span class="soon">Coming soon</span>
				<h3>Connect your property system</h3>
				<p>
					We are working toward bringing your listings across from Hospitable, Lodgify, Guesty,
					OwnerRez and Hostaway, so you do not have to type them twice.
				</p>
				<a class="leather apply" href="mailto:{CONTACT_SUPPORT}?subject=My%20property%20system">
					Tell us yours
				</a>
			</div>
			<SystemBeams />
		</article>

		<article class="tile host">
			<img class="house" src="/icons/house.webp" alt="" width="220" height="220" loading="lazy" />
			<div class="copy">
				<h3>Got a place? Host better guests.</h3>
				<p class="pledge">Only vetted guests. Make your own house rules.</p>
				<p>Guest ID verification built in, and payment is confirmed before the booking is.</p>
				{#if !signedIn}
					<div class="join">
						<Button variant="leather" size="lg" onclick={onstart}>Create account</Button>
					</div>
				{/if}
			</div>
		</article>
	</div>
</section>

<style>
	.features {
		display: flex;
		flex-direction: column;
		gap: 40px;
		scroll-margin-top: 96px;
	}
	.intro {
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
		max-width: 16ch;
		margin: 0;
		font-size: clamp(30px, 4.4vw, 48px);
		font-weight: 500;
		letter-spacing: -0.05em;
		line-height: 1.08;
		text-wrap: balance;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	.bento {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 20px;
	}
	.tile {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		box-sizing: border-box;
		min-width: 0;
		padding: 28px;
		overflow: hidden;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.cashback,
	.verify,
	.fair {
		grid-column: span 2;
	}
	.globe,
	.systems,
	.host {
		grid-column: 1 / -1;
	}
	.systems {
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
		gap: 32px;
	}
	.systems .copy {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		max-width: 420px;
	}
	.soon {
		padding: 4px 12px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 600;
	}
	.host {
		flex-direction: row;
		align-items: center;
		justify-content: center;
		gap: 40px;
		background: var(--bg-sand);
	}
	h3 {
		margin: 0;
		font-size: 22px;
		font-weight: 600;
		letter-spacing: -0.03em;
		line-height: 1.2;
		text-wrap: balance;
	}
	.tile > :global(.bg-button) {
		margin-top: auto;
	}
	ul,
	ol {
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: 100%;
		margin: 8px 0;
		padding: 0;
		list-style: none;
	}
	.cashback li {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 16px;
		border-radius: 18px;
		background: var(--bg-sunken);
		font-weight: 500;
	}
	.cashback li img {
		object-fit: contain;
	}
	.cashback li strong {
		margin-left: auto;
		color: var(--bg-verified-ink);
		font-variant-numeric: tabular-nums;
	}
	.verify li {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.tick {
		display: flex;
		color: var(--bg-verified-ink);
	}
	.tile.globe {
		padding: 0;
		overflow: visible;
		border: 0;
		background: transparent;
		box-shadow: none;
	}
	.globe .copy {
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: center;
		text-align: center;
		gap: 12px;
		padding: 28px 28px 0;
	}
	.with-touch {
		display: none;
	}
	@media (pointer: coarse) {
		.with-mouse {
			display: none;
		}
		.with-touch {
			display: inline;
		}
	}
	.sphere {
		width: 100%;
	}
	.art {
		width: 96px;
		height: 96px;
		object-fit: contain;
	}
	.house {
		width: 220px;
		height: 220px;
		object-fit: contain;
	}
	.host .copy {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		max-width: 440px;
	}
	.host h3 {
		font-size: clamp(24px, 3vw, 32px);
	}
	.host .pledge {
		font-size: 20px;
		font-weight: 600;
	}
	.host,
	.host p {
		color: var(--bg-sand-ink);
	}
	.join {
		margin-top: 8px;
	}
	.apply {
		justify-content: center;
		height: 48px;
		margin-top: 8px;
		text-decoration: none;
	}
	@media (max-width: 900px) {
		.systems {
			flex-direction: column;
			align-items: stretch;
		}
		.systems :global(.beams) {
			align-self: center;
		}
		.cashback,
		.verify,
		.fair {
			grid-column: 1 / -1;
		}
		.host {
			flex-direction: column;
			gap: 16px;
			text-align: center;
		}
		.host .copy {
			align-items: center;
		}
		.house {
			width: 160px;
			height: 160px;
		}
	}
</style>
