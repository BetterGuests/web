<script lang="ts">
	import StickerArt from '#lib/components/StickerArt.svelte';
	import { STICKERS } from '#lib/messages/stickers.ts';

	interface Props {
		onpick: (name: string) => void;
	}

	let { onpick }: Props = $props();
</script>

<div class="tray" role="group" aria-label="Otter stickers">
	{#each STICKERS as sticker (sticker.name)}
		<button
			type="button"
			aria-label="Send {sticker.label}"
			onclick={() => {
				onpick(sticker.name);
			}}
		>
			<StickerArt {sticker} />
		</button>
	{/each}
</div>

<style>
	.tray {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 2px;
		margin-bottom: 8px;
		padding: 4px;
		border-radius: 16px;
		background: var(--bg-sunken);
	}
	button {
		padding: 0;
		border: 0;
		border-radius: 12px;
		background: transparent;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	@media (min-width: 961px) {
		.tray {
			grid-template-columns: repeat(8, minmax(0, 1fr));
		}
	}
</style>
