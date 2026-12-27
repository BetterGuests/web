<script lang="ts">
	import { FAVORITE_PROVIDER, FAVORITE_SIGN_UP, PMS_PROVIDERS } from '#lib/content/pmsProviders.ts';

	const favorite = PMS_PROVIDERS.find(({ id }) => id === FAVORITE_PROVIDER);
</script>

{#if favorite}
	<section class="suggestion" aria-label="No property system yet?">
		<img src={favorite.art} alt="" width="48" height="48" style:background={favorite.fill} />
		<div class="copy">
			<strong>No property system yet?</strong>
			<p>Get {favorite.name}, our favorite. Then come back and connect it here.</p>
		</div>
		<a href={FAVORITE_SIGN_UP} target="_blank" rel="external noopener">Get {favorite.name}</a>
	</section>
{/if}

<style>
	.suggestion {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 16px;
		box-sizing: border-box;
		width: 100%;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		text-align: left;
	}
	img {
		border-radius: 14px;
		object-fit: contain;
		box-shadow: var(--bg-shadow-rest);
	}
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--bg-ink);
		font-size: 15px;
		font-weight: 600;
	}
	.copy {
		flex: 1 1 200px;
		min-width: 0;
	}
	strong {
		color: var(--bg-ink);
		font-size: 16px;
		font-weight: 600;
		line-height: 1.4;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
		text-wrap: pretty;
	}
</style>
