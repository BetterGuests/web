<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	interface Props {
		label: string;
		editLabel: string;
		onedit: () => void;
		ondelete: () => void;
		open?: boolean;
	}

	let { label, editLabel, onedit, ondelete, open = $bindable(false) }: Props = $props();

	const id = $props.id();
	let root = $state<HTMLDivElement>();
	let trigger = $state<HTMLButtonElement>();

	function run(action: () => void) {
		open = false;
		action();
	}

	function closeOutside(event: Event) {
		if (open && event.target instanceof Node && !root?.contains(event.target)) open = false;
	}

	function closeOnEscape(event: KeyboardEvent) {
		if (!open || event.key !== 'Escape') return;
		open = false;
		trigger?.focus();
	}
</script>

<svelte:window onpointerdown={closeOutside} onfocusin={closeOutside} onkeydown={closeOnEscape} />

<div class="card-menu" bind:this={root}>
	<button
		bind:this={trigger}
		type="button"
		class="dots"
		aria-label={`Options for ${label}`}
		aria-expanded={open}
		aria-controls={`${id}-menu`}
		onclick={() => {
			open = !open;
		}}
	>
		<Icon name="more" size={18} />
	</button>
	{#if open}
		<ul id={`${id}-menu`} class="menu">
			<li>
				<button
					type="button"
					onclick={() => {
						run(onedit);
					}}>{editLabel}</button
				>
			</li>
			<li>
				<button
					type="button"
					class="danger"
					onclick={() => {
						run(ondelete);
					}}>Delete</button
				>
			</li>
		</ul>
	{/if}
</div>

<style>
	.card-menu {
		position: relative;
		display: flex;
		justify-content: flex-end;
	}
	.dots {
		display: grid;
		place-items: center;
		width: var(--dots-size, 36px);
		height: var(--dots-size, 36px);
		padding: 0;
		border: var(--dots-border, 0);
		border-radius: 50%;
		background: var(--dots-surface, var(--bg-glass));
		backdrop-filter: blur(18px) saturate(1.4);
		color: var(--dots-ink, #1f1b16);
		cursor: pointer;
	}
	.menu {
		position: absolute;
		top: calc(100% + 6px);
		right: 0;
		z-index: 5;
		box-sizing: border-box;
		width: 160px;
		margin: 0;
		padding: 6px;
		border-radius: 16px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-ink);
		list-style: none;
	}
	.menu button {
		display: block;
		width: 100%;
		padding: 10px 12px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 15px;
		line-height: 1.3;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.menu button:hover,
	.menu button:focus-visible {
		background: color-mix(in srgb, var(--bg-ink) 12%, transparent);
	}
	.menu .danger {
		color: var(--bg-error);
	}
	.menu .danger:hover,
	.menu .danger:focus-visible {
		background: color-mix(in srgb, var(--bg-error) 16%, transparent);
	}
	.dots:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .dots {
			color: var(--dots-ink, #ffffff);
		}
	}
	:global(:root[data-theme='dark']) .dots {
		color: var(--dots-ink, #ffffff);
	}
</style>
