<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
	import CountStepper from '#lib/components/CountStepper.svelte';
	import Modal from '#lib/components/Modal.svelte';

	interface Props {
		open: boolean;
		guests: number;
		maxGuests: number;
		onsave: (guests: number) => void;
	}

	let { open = $bindable(false), guests, maxGuests, onsave }: Props = $props();

	let draft = $derived(String(open ? Math.min(guests, maxGuests) : guests));

	function save() {
		const chosen = Number(draft);
		open = false;
		onsave(chosen);
	}
</script>

<Modal bind:open title="Guests" narrow seamless>
	<CountStepper label="Guests" limits={{ min: 1, max: maxGuests, step: 1 }} bind:value={draft} />
	<p class="limit">This stay fits up to {maxGuests}.</p>
	<Button fullWidth onclick={save}>Save guests</Button>
</Modal>

<style>
	.limit {
		margin: 12px 0 16px;
		color: var(--bg-ink-2);
		font-size: 14px;
		text-align: center;
	}
</style>
