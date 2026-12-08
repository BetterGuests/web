<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	interface Props {
		icon: string;
		name: string;
		hint: string;
		onclick: () => void;
	}

	let { icon, name, hint, onclick }: Props = $props();
</script>

<button type="button" class="idea" aria-haspopup="dialog" {onclick}>
	<span class="badge"><Icon name={icon} size={22} /></span>
	<span class="name">{name}</span>
	<span class="hint">{hint}</span>
	<span class="plus" aria-hidden="true"><Icon name="plus" size={16} /></span>
</button>

<style>
	.idea {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		min-height: 132px;
		padding: var(--bg-card-pad);
		border: 0;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: box-shadow var(--bg-hover-time) var(--bg-hover-ease);
	}
	.idea:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.idea:hover {
			box-shadow: var(--bg-shadow-floating);
		}
	}
	.badge {
		display: grid;
		flex-shrink: 0;
		place-items: center;
		width: 40px;
		height: 40px;
		margin-bottom: 8px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
	}
	.name {
		font-size: 16px;
		font-weight: 600;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.hint {
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.35;
	}
	.plus {
		position: absolute;
		top: 16px;
		right: 16px;
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink-2);
	}
</style>
