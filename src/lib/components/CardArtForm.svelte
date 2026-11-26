<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { linkCardArt, startCardArt } from '#lib/api/cards.ts';
	import { createVaultCard, loadCollect, type CollectForm } from '#lib/billing/vgsCollect.ts';
	import { Banner, Button } from '#lib/brand/index.ts';

	interface Props {
		cardId: string;
		onadded: () => void;
	}

	const FIELD_STYLE = { 'font-size': '16px', color: '#1c1917' };
	const MISMATCH_STATUS = 422;

	let { cardId, onadded }: Props = $props();

	const fieldId = $props.id();
	let form: CollectForm | undefined;
	let accessToken = '';
	let ready = $state(false);
	let saving = $state(false);
	let problem = $state('');

	async function open() {
		problem = '';
		ready = false;
		try {
			const [session, collect] = await Promise.all([startCardArt(cardId), loadCollect()]);
			await tick();
			accessToken = session.accessToken;
			form = collect.create(session.vaultId, session.environment, () => undefined);
			form.cardholderNameField(`#${fieldId}-name`, {
				placeholder: 'Name on card',
				css: FIELD_STYLE
			});
			form.cardNumberField(`#${fieldId}-number`, { placeholder: 'Card number', css: FIELD_STYLE });
			form.cardExpirationDateField(`#${fieldId}-expiry`, {
				placeholder: 'MM / YY',
				css: FIELD_STYLE
			});
			form.cardCVCField(`#${fieldId}-cvc`, { placeholder: 'CVC', css: FIELD_STYLE });
			ready = true;
		} catch {
			problem = 'We could not open the secure card form. Try again later.';
		}
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!form || !ready || saving) return;
		saving = true;
		problem = '';
		try {
			const vaultCard = await createVaultCard(form, accessToken);
			await linkCardArt(cardId, vaultCard);
			onadded();
		} catch (error) {
			const mismatch =
				error instanceof Error && 'status' in error && error.status === MISMATCH_STATUS;
			problem = mismatch
				? 'Those details are for a different card. Enter the card you picked.'
				: 'We could not add the card image. Check your details and try again.';
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void open();
	});
</script>

<form class="form" onsubmit={save}>
	<p>Enter this card once more. Your details go straight to our card vault.</p>
	<div class="field" id="{fieldId}-name"></div>
	<div class="field" id="{fieldId}-number"></div>
	<div class="pair">
		<div class="field" id="{fieldId}-expiry"></div>
		<div class="field" id="{fieldId}-cvc"></div>
	</div>
	{#if problem}<Banner tone="error">{problem}</Banner>{/if}
	<Button type="submit" fullWidth loading={saving} disabled={!ready}>Add card image</Button>
</form>

<style>
	.form {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-align: center;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.field {
		box-sizing: border-box;
		height: 52px;
		padding: 0 14px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-input);
		background: #ffffff;
	}
	.field :global(iframe) {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
	}
</style>
