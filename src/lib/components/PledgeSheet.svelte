<script lang="ts">
	import { Button, Checkbox } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { PLEDGES } from '#lib/content/pledge.ts';
	import { agreeToPledge, closePledge, pledge } from '#lib/ui/pledge.svelte.ts';

	const words = $derived(PLEDGES[pledge.role]);
	let rulesTicked = $state(false);

	$effect(() => {
		if (pledge.open) rulesTicked = false;
	});
</script>

<Modal bind:open={pledge.open} narrow title={words.title} onclose={closePledge}>
	<div class="pledge">
		<h3 class="serif headline">{words.headline}</h3>
		<p class="intro">{words.intro}</p>
		<ul class="promises">
			{#each words.promises as promise (promise)}
				<li>
					<span class="tick" aria-hidden="true"><Icon name="check" size={16} /></span>
					<span>{promise}</span>
				</li>
			{/each}
		</ul>
		<div class="actions">
			{#if pledge.asking}
				{#if words.rulesTick}
					<div class="rules-tick">
						<Checkbox bind:checked={rulesTicked}>{words.rulesTick}</Checkbox>
					</div>
				{/if}
				<Button
					variant="accent"
					size="lg"
					fullWidth
					disabled={Boolean(words.rulesTick) && !rulesTicked}
					onclick={agreeToPledge}>{words.agree}</Button
				>
				<Button variant="ghost" size="md" fullWidth onclick={closePledge}>Not now</Button>
			{:else}
				<Button variant="secondary" size="lg" fullWidth onclick={closePledge}>Done</Button>
			{/if}
		</div>
	</div>
</Modal>

<style>
	.pledge {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.headline {
		margin: 0;
		font-size: 28px;
		font-weight: 500;
		line-height: 1.15;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.intro {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
	}
	.promises {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 4px 0;
		padding: 0;
		list-style: none;
	}
	.promises li {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		font-size: 16px;
		line-height: 1.4;
	}
	.tick {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-verified-bg, var(--bg-sunken));
		color: var(--bg-verified-ink);
	}
	.rules-tick {
		margin-bottom: 8px;
	}
	.actions {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-top: 8px;
	}
</style>
