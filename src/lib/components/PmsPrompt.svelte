<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
	import PmsImportOverlay from '#lib/components/PmsImportOverlay.svelte';
	import { PMS_PROVIDERS } from '#lib/content/pmsProviders.ts';
	import type { ListingForm } from '#lib/stays/listingForm.ts';

	interface Props {
		showPrompt?: boolean;
		framed?: boolean;
		headed?: boolean;
		onimported?: () => void;
		onfinish?: (form: ListingForm) => void;
	}

	let { showPrompt = true, framed = false, headed = true, onimported, onfinish }: Props = $props();

	let open = $state(false);
</script>

{#if showPrompt}
	<div class="prompt" class:framed class:headless={!headed}>
		<span class="marks" aria-hidden="true">
			{#each PMS_PROVIDERS as system (system.id)}
				<img src={system.art} alt="" width="32" height="32" style:background={system.fill} />
			{/each}
		</span>
		{#if headed}
			<span class="copy">
				<strong>Have a property system?</strong>
				<span>Bring your places across instead of typing them.</span>
			</span>
		{/if}
		<Button
			variant={headed ? 'secondary' : 'primary'}
			size={headed ? 'sm' : 'md'}
			onclick={() => {
				open = true;
			}}
		>
			Import places
		</Button>
	</div>
{/if}

<PmsImportOverlay bind:open {onimported} {onfinish} />

<style>
	.prompt {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 16px;
		width: 100%;
		max-width: 720px;
		text-align: left;
	}
	.framed {
		box-sizing: border-box;
		justify-content: space-between;
		max-width: none;
		padding: 16px;
		border-radius: var(--bg-radius-action-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.headless {
		flex-direction: column;
		align-items: flex-start;
		gap: 20px;
	}
	.marks {
		display: flex;
	}
	.marks img {
		border: 2px solid var(--bg-ground);
		border-radius: 10px;
		object-fit: contain;
	}
	.framed .marks img {
		border-color: var(--bg-card);
	}
	.marks img + img {
		margin-left: -10px;
	}
	.headless .marks img {
		width: 48px;
		height: 48px;
		border-radius: 14px;
	}
	.copy {
		display: flex;
		flex: 1 1 200px;
		flex-direction: column;
		gap: 2px;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.4;
	}
	.copy strong {
		color: var(--bg-ink);
		font-size: 16px;
		font-weight: 600;
	}
</style>
