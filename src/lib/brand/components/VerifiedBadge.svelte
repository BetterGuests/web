<script lang="ts">
	import Stamp from '#lib/components/Stamp.svelte';

	/**
	 * The one way to show that Better Guests checked someone's ID. Blue marks
	 * verified IDs; green stays for success and savings. `pill` sits on its own,
	 * `inline` sits in a line of text.
	 */
	interface Props {
		label?: string;
		variant?: 'pill' | 'inline';
		size?: 'sm' | 'md';
	}

	let { label = 'Verified', variant = 'pill', size = 'md' }: Props = $props();

	const stampSize = $derived(size === 'sm' ? 14 : 16);
</script>

<span class="verified-badge" data-variant={variant} data-size={size}>
	<Stamp size={stampSize} color="var(--bg-trust)" />
	{label}
</span>

<style>
	.verified-badge {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		width: fit-content;
		color: var(--bg-trust-ink);
		font-size: 14px;
		font-weight: 500;
		line-height: 1;
		white-space: nowrap;
		user-select: none;
	}
	.verified-badge[data-variant='pill'] {
		height: 30px;
		padding: 0 12px 0 9px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-trust-bg);
		font-size: 13px;
	}
	.verified-badge[data-size='sm'] {
		gap: 4px;
		font-size: 12px;
	}
	.verified-badge[data-variant='pill'][data-size='sm'] {
		height: 24px;
		padding: 0 9px 0 7px;
	}
</style>
