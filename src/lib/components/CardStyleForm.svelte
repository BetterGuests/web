<script lang="ts">
	import { styleCard } from '#lib/api/cards.ts';
	import { BANK_NAME_MAX, CARD_COLORS } from '#lib/billing/cardStyle.ts';
	import { Banner, Button, TextField } from '#lib/brand/index.ts';

	interface Props {
		cardId: string;
		bankName: string;
		color: string;
		onsaved: (bankName: string, color: string) => void;
	}

	const REFUSED_STATUS = 422;

	let { cardId, bankName, color, onsaved }: Props = $props();

	let name = $derived(bankName);
	let picked = $derived(color);
	let saving = $state(false);
	let problem = $state('');

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		saving = true;
		problem = '';
		const tidied = name.trim().replace(/\s+/g, ' ');
		try {
			await styleCard(cardId, tidied, picked);
			onsaved(tidied, picked);
		} catch (error) {
			const refused =
				error instanceof Error && 'status' in error && error.status === REFUSED_STATUS;
			problem = refused
				? 'Enter just your bank’s name, with no card numbers.'
				: 'We could not save your card style. Try again.';
		} finally {
			saving = false;
		}
	}
</script>

<form class="form" onsubmit={save}>
	<TextField label="Bank name" maxlength={BANK_NAME_MAX} autocomplete="off" bind:value={name} />
	<fieldset>
		<legend>Card color</legend>
		<div class="swatches">
			<label class="swatch usual">
				<input type="radio" name="card-color" value="" bind:group={picked} />
				<span>Usual</span>
			</label>
			{#each CARD_COLORS as option (option.id)}
				<label class="swatch" style:--from={option.from} style:--to={option.to}>
					<input type="radio" name="card-color" value={option.id} bind:group={picked} />
					<span>{option.label}</span>
				</label>
			{/each}
		</div>
	</fieldset>
	{#if problem}<Banner tone="error">{problem}</Banner>{/if}
	<Button type="submit" fullWidth loading={saving}>Save card style</Button>
</form>

<style>
	.form {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 8px;
		padding: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.swatches {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}
	.swatch {
		--from: var(--bg-sunken);
		--to: var(--bg-sunken);
		position: relative;
		display: grid;
		place-items: center;
		height: 48px;
		border-radius: 12px;
		background: linear-gradient(135deg, var(--from), var(--to));
		color: #ffffff;
		font-size: 13px;
		cursor: pointer;
	}
	.usual {
		color: var(--bg-ink);
	}
	.swatch input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.swatch:has(input:checked) {
		outline: 3px solid var(--bg-ink);
		outline-offset: 2px;
	}
	.swatch:has(input:focus-visible) {
		outline: 3px solid var(--bg-focus);
		outline-offset: 2px;
	}
</style>
