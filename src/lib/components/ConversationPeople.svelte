<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Conversation } from '#lib/api/messages.ts';
	import { Avatar } from '#lib/brand/index.ts';
	import { hostId } from '#lib/stays/stays.ts';
	import { stayCover } from '#lib/messages/stayCovers.svelte.ts';

	interface Props {
		conversation: Conversation;
		bookingId?: string;
		onguestprofile: () => void;
	}

	let { conversation, bookingId, onguestprofile }: Props = $props();

	const hasTrip = $derived(conversation.role === 'host' && Boolean(bookingId));

	const profileHref = $derived(
		conversation.role === 'guest'
			? resolve('/users/[id]', { id: hostId(conversation.counterpartyName) })
			: undefined
	);

	const stayHref = $derived.by(() => {
		if (hasTrip && bookingId) return resolve('/hosting/reservations/[bookingId]', { bookingId });
		const query = bookingId ? `?booking=${encodeURIComponent(bookingId)}` : '';
		return resolve(`/stays/${conversation.listingId}${query}` as '/');
	});

	let open = $state(false);
	let root = $state<HTMLDivElement>();

	const cover = $derived(stayCover(conversation.listingId));
	const personLabel = $derived(conversation.role === 'guest' ? 'Host' : 'Guest');
	const stayLabel = $derived(hasTrip ? 'Trip' : 'Stay');

	function closeOnOutsideClick(event: MouseEvent) {
		if (!open || !(event.target instanceof Element)) return;
		if (event.target.closest('.toggle')) return;
		if (root?.contains(event.target) && event.target.closest('a, .profile')) return;
		open = false;
	}

	function closeOnEscape(event: KeyboardEvent) {
		if (open && event.key === 'Escape') open = false;
	}
</script>

<svelte:window onclick={closeOnOutsideClick} onkeydown={closeOnEscape} />

<div class="who" class:open class:stacked={cover} bind:this={root}>
	{#if cover}
		<div class="faces">
			<a
				class="part stay"
				href={stayHref}
				tabindex={open ? undefined : -1}
				aria-hidden={open ? undefined : 'true'}
			>
				<img src={cover.url} alt={cover.alt} draggable="false" />
				<span class="tag">{stayLabel}</span>
			</a>
			{#if profileHref}
				<a
					class="part person"
					href={profileHref}
					tabindex={open ? undefined : -1}
					aria-hidden={open ? undefined : 'true'}
				>
					<Avatar
						name={conversation.counterpartyName}
						src={conversation.counterpartyAvatarUrl}
						size="sm"
					/>
					<span class="tag">{personLabel}</span>
				</a>
			{:else}
				<button
					class="part person profile"
					type="button"
					tabindex={open ? undefined : -1}
					aria-hidden={open ? undefined : 'true'}
					aria-label="View {conversation.counterpartyName}'s profile"
					onclick={() => {
						open = false;
						onguestprofile();
					}}
				>
					<Avatar
						name={conversation.counterpartyName}
						src={conversation.counterpartyAvatarUrl}
						size="sm"
					/>
					<span class="tag">{personLabel}</span>
				</button>
			{/if}
		</div>
		<h1>{conversation.counterpartyName}</h1>
		<p>{conversation.listingTitle}</p>
		<button
			class="toggle"
			type="button"
			aria-expanded={open}
			aria-label="Show {personLabel.toLowerCase()} and {stayLabel.toLowerCase()} for {conversation.counterpartyName}"
			onclick={() => (open = !open)}
		></button>
	{:else}
		{#if profileHref}
			<a class="plain" href={profileHref}>
				<Avatar
					name={conversation.counterpartyName}
					src={conversation.counterpartyAvatarUrl}
					size="sm"
				/>
				<h1>{conversation.counterpartyName}</h1>
			</a>
		{:else}
			<button
				class="plain profile"
				type="button"
				aria-label="View {conversation.counterpartyName}'s profile"
				onclick={onguestprofile}
			>
				<Avatar
					name={conversation.counterpartyName}
					src={conversation.counterpartyAvatarUrl}
					size="sm"
				/>
				<h1>{conversation.counterpartyName}</h1>
			</button>
		{/if}
		<a class="title-link" href={stayHref}>{conversation.listingTitle}</a>
	{/if}
</div>

<style>
	.who {
		--spring: cubic-bezier(0.34, 1.4, 0.64, 1);
		position: relative;
		display: flex;
		grid-column: 2;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		min-width: 0;
		text-align: center;
	}
	.faces {
		position: relative;
		width: 44px;
		height: 44px;
	}
	.part {
		position: absolute;
		display: flex;
		flex-direction: column;
		align-items: center;
		color: inherit;
		text-decoration: none;
		transition:
			transform 420ms var(--spring),
			width 320ms ease,
			height 320ms ease;
	}
	.stay {
		inset: 0 auto auto 0;
		z-index: 1;
	}
	.stay img {
		display: block;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		object-fit: cover;
		background: var(--bg-sunken);
		transition:
			width 320ms ease,
			height 320ms ease;
	}
	.person {
		right: -6px;
		bottom: -4px;
		z-index: 2;
		border-radius: var(--bg-radius-pill);
	}
	.person :global(.bg-avatar) {
		width: 26px;
		height: 26px;
		box-shadow: 0 0 0 2px var(--bg-ground);
		font-size: 12px;
		transition:
			width 320ms ease,
			height 320ms ease,
			font-size 320ms ease;
	}
	.tag {
		position: absolute;
		bottom: -6px;
		padding: 1px 7px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink);
		color: var(--bg-ground);
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.02em;
		white-space: nowrap;
		opacity: 0;
		transform: translateY(4px) scale(0.9);
		transition:
			opacity 200ms ease,
			transform 260ms var(--spring);
		pointer-events: none;
	}
	.open .stay {
		transform: translateX(-34px);
	}
	.open .person {
		transform: translate(30px, -4px);
	}
	.open .stay img,
	.open .person :global(.bg-avatar) {
		width: 44px;
		height: 44px;
	}
	.open .person :global(.bg-avatar) {
		font-size: 20px;
	}
	.open .tag {
		opacity: 1;
		transform: none;
		transition-delay: 120ms;
	}
	button.profile {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	.open a.part:hover img,
	.open a.part:hover :global(.bg-avatar),
	.open button.part:hover :global(.bg-avatar) {
		box-shadow: 0 0 0 2px var(--bg-ink);
	}
	.part:focus-visible,
	.toggle:focus-visible,
	.plain:focus-visible,
	.title-link:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.stacked h1 {
		margin-top: 8px;
	}
	.toggle {
		position: absolute;
		inset: -4px;
		z-index: 3;
		padding: 0;
		border: 0;
		border-radius: 14px;
		background: transparent;
		cursor: pointer;
	}
	.open .toggle {
		pointer-events: none;
	}
	.plain {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		max-width: 100%;
		color: inherit;
		text-decoration: none;
	}
	a.plain:hover h1,
	button.plain:hover h1,
	.title-link:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	h1,
	p,
	.title-link {
		max-width: 100%;
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	h1 {
		margin-top: 4px;
		font-size: 18px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	p,
	.title-link {
		color: var(--bg-ink-2);
		font-size: 13px;
		text-decoration: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.part,
		.stay img,
		.person :global(.bg-avatar),
		.tag {
			transition: none;
		}
	}
</style>
