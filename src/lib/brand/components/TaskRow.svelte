<script lang="ts">
	type Status = 'todo' | 'checking' | 'approved' | 'rejected' | 'off';

	interface Props {
		label: string;
		amount: string;
		pct?: string;
		status?: Status;
		note?: string;
		sub?: string;
		photoUrl?: string;
		divider?: boolean;
		onclick?: () => void;
	}

	let {
		label,
		amount,
		pct,
		status = 'todo',
		note,
		sub: subOverride,
		photoUrl,
		divider = true,
		onclick
	}: Props = $props();

	const sub = $derived(
		subOverride ??
			{
				todo: pct ? `Snap a photo · ${pct}` : 'Snap a photo',
				checking: 'Checking photo…',
				approved: 'Approved',
				rejected: note === undefined || note === '' ? 'Not accepted' : note,
				off: 'Not offered here'
			}[status]
	);
	const hasPhoto = $derived(
		status === 'checking' || status === 'approved' || status === 'rejected'
	);
	const actionable = $derived(!!onclick && status !== 'off' && status !== 'checking');
</script>

<svelte:element
	this={actionable ? 'button' : 'div'}
	type={actionable ? 'button' : undefined}
	class="bg-task {status}"
	class:divider
	onclick={actionable ? onclick : undefined}
	aria-busy={status === 'checking' || undefined}
	role={actionable ? undefined : 'group'}
	aria-label={actionable ? undefined : label}
>
	<span class="thumb" class:photo={hasPhoto} aria-hidden="true">
		{#if hasPhoto && photoUrl}
			<img src={photoUrl} alt="" />
		{:else if !hasPhoto}
			<svg
				width="20"
				height="20"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				stroke-linecap="round"
				stroke-linejoin="round"
				><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg
			>
		{/if}
		{#if status === 'approved'}
			<span class="seal">
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.2"
					stroke-linecap="round"
					stroke-linejoin="round"><path d="M6 12.5l4 4 8-9" /></svg
				>
			</span>
		{/if}
	</span>
	<span class="text">
		<span class="label">{label}</span>
		<span class="sub">{sub}</span>
	</span>
	<span class="amount">{amount}</span>
</svelte:element>

<style>
	.bg-task {
		display: flex;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		min-height: 72px;
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		text-align: left;
	}
	button.bg-task {
		cursor: pointer;
	}
	button.bg-task:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
		border-radius: var(--bg-radius-chip);
		corner-shape: var(--bg-corner);
	}
	.divider {
		box-shadow: 0 -1px 0 var(--bg-hairline);
	}

	.thumb {
		position: relative;
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 48px;
		height: 48px;
		overflow: hidden;
		border: 1.5px dashed var(--bg-secondary-border);
		border-radius: 14px;
		background: var(--bg-sunken);
		color: var(--bg-ink-3);
		transition: border-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	@media (hover: hover) {
		button.todo:hover .thumb {
			border-color: var(--bg-secondary-border-hover);
		}
	}
	.thumb.photo {
		border: 0;
		background: linear-gradient(160deg, #b8a78c, #6e5d47);
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.checking .thumb {
		opacity: 0.6;
	}
	.rejected .thumb img,
	.rejected .thumb.photo {
		filter: brightness(0.45);
	}
	.seal {
		position: absolute;
		right: 3px;
		bottom: 3px;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 18px;
		height: 18px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
	}

	.text {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.label {
		font-size: 15px;
		font-weight: 500;
	}
	.sub {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.approved .sub {
		color: var(--bg-verified-ink);
	}
	.rejected .sub {
		color: var(--bg-error);
	}
	.off .sub {
		color: var(--bg-ink-3);
	}

	.amount {
		color: var(--bg-ink-3);
		font-size: 15px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}
	.approved .amount {
		color: var(--bg-verified-ink);
	}
	.off {
		opacity: 0.55;
	}
	.off .amount {
		text-decoration: line-through;
	}

	@media (prefers-reduced-motion: no-preference) {
		.checking .thumb {
			animation: breathe 1.4s ease-in-out infinite alternate;
		}
	}
	@keyframes breathe {
		to {
			opacity: 0.35;
		}
	}
</style>
