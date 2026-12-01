<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
	import AutoMessagesEditor from '#lib/components/AutoMessagesEditor.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';

	let open = $state(false);
</script>

<Button
	variant="secondary"
	size="md"
	fullWidth
	onclick={() => {
		open = true;
	}}
>
	{#snippet leading()}<Icon name="chat" size={18} />{/snippet}
	Automatic messages
</Button>

<Modal bind:open sheet title="Automatic messages">
	{#if open}
		<div class="editor">
			<AutoMessagesEditor listingId={null} />
		</div>
	{/if}
</Modal>

<style>
	.editor {
		display: flex;
		flex-direction: column;
		gap: 24px;
		min-width: 0;
		--gutter: 16px;
	}
	@media (min-width: 721px) {
		.editor {
			--gutter: 28px;
		}
	}
</style>
