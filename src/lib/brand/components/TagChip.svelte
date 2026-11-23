<script lang="ts">
	interface Props {
		label: string;
	}

	let { label }: Props = $props();

	const ICONS = {
		new: ['M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6L4.5 11l5.6-1.9z', 'M19 3v4M17 5h4'],
		verified: [
			'M12 2.5l2.4 1.7 2.9-.2.9 2.8 2.4 1.7-.9 2.8.9 2.8-2.4 1.7-.9 2.8-2.9-.2L12 21.5l-2.4-1.7-2.9.2-.9-2.8-2.4-1.7.9-2.8-.9-2.8 2.4-1.7.9-2.8 2.9.2z',
			'M8.6 12.2l2.3 2.3 4.6-4.7'
		],
		favourite: ['M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z'],
		tag: [
			'M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.3 7.3a1 1 0 0 1-1.4 0z',
			'M8 8h.01'
		]
	};

	const kind = $derived.by(() => {
		const text = label.toLowerCase();
		if (text.includes('verified')) return 'verified';
		if (text.includes('new')) return 'new';
		if (text.includes('favourite') || text.includes('favorite')) return 'favourite';
		return 'tag';
	});
</script>

<span class="chip" class:verified={kind === 'verified'}>
	<svg
		width="14"
		height="14"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.9"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		{#each ICONS[kind] as d (d)}<path {d} />{/each}
	</svg>
	{label}
</span>

<style>
	.chip {
		position: absolute;
		top: 12px;
		left: 12px;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		height: 28px;
		padding: 0 11px 0 8px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-glass);
		backdrop-filter: blur(18px) saturate(1.4);
		-webkit-backdrop-filter: blur(18px) saturate(1.4);
		box-shadow: inset 0 0 0 1px var(--bg-glass-edge);
		color: var(--bg-ink);
		font-size: 12px;
		font-weight: 500;
		white-space: nowrap;
	}
	.verified svg {
		stroke: var(--bg-verified-ink);
	}
</style>
