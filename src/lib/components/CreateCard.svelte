<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	interface Props {
		label: string;
		href?: string;
		onclick?: () => void;
	}

	let { label, href, onclick }: Props = $props();
</script>

{#snippet face()}
	<Icon name="plus" size={32} />
	<span class="label">{label}</span>
{/snippet}

{#if href}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a class="create-card" {href} draggable="false">{@render face()}</a>
{:else}
	<button type="button" class="create-card" {onclick}>{@render face()}</button>
{/if}

<style>
	.create-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		aspect-ratio: 1;
		padding: var(--bg-card-pad);
		border: 1.5px dashed color-mix(in srgb, var(--bg-ink) 22%, transparent);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: none;
		color: var(--bg-ink-3);
		font: inherit;
		text-align: center;
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			border-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.label {
		color: var(--bg-ink);
		font-size: 16px;
		font-weight: 600;
		line-height: 1.25;
	}
	.create-card:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
	}
	@media (hover: hover) {
		.create-card:hover {
			border-color: color-mix(in srgb, var(--bg-ink) 40%, transparent);
			background: var(--bg-sunken);
			color: var(--bg-ink-2);
		}
	}
</style>
