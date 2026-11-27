<script lang="ts">
	import { KIND_INFO, type FeedEvent, type FeedTone } from '#lib/admin/feed.ts';
	import Icon from '#lib/components/Icon.svelte';
	import PanelEmpty from '#lib/components/PanelEmpty.svelte';

	interface Props {
		events: readonly FeedEvent[];
		fresh?: ReadonlySet<string>;
	}

	let { events, fresh = new Set() }: Props = $props();

	const stamp = new Intl.DateTimeFormat('en-US', {
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false
	});

	const TONE_ICONS: Record<FeedTone, string> = {
		member: 'profile',
		booking: 'cal',
		money: 'card',
		listing: 'bed',
		alert: 'warn'
	};
</script>

{#if events.length === 0}
	<PanelEmpty image="/icons/camp-lantern.webp" message="Nothing here yet." />
{:else}
	<ol class="stream">
		{#each events as event (event.id)}
			{@const tone = KIND_INFO[event.kind].tone}
			<li class={tone} class:fresh={fresh.has(event.id)}>
				<span class="badge" aria-hidden="true"><Icon name={TONE_ICONS[tone]} size={14} /></span>
				<time datetime={event.at}>{stamp.format(new Date(event.at))}</time>
				<p>
					<span class="kind">{event.label}</span>
					<span class="from">·</span>
					<span class="name">{event.subject}</span>
				</p>
				{#if event.place}
					<p class="detail">location — "{event.place.toLowerCase()}"</p>
				{/if}
				{#if event.detail}
					<p class="detail">{event.detail}</p>
				{/if}
			</li>
		{/each}
	</ol>
{/if}

<style>
	.stream {
		display: flex;
		flex-direction: column;
		gap: 0;
		margin: 0;
		padding: 0;
		list-style: none;
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 12px;
		line-height: 1.45;
	}
	li {
		position: relative;
		min-width: 0;
		padding: 8px 18px 8px 48px;
		transition: background-color var(--bg-hover-time, 150ms) var(--bg-hover-ease, ease-out);
	}
	li:hover {
		background: color-mix(in srgb, var(--badge) 12%, transparent);
	}
	.badge {
		position: absolute;
		top: 9px;
		left: 18px;
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--badge) 18%, transparent);
		color: var(--badge);
	}
	.member {
		--badge: var(--live, #23a55a);
	}
	.money {
		--badge: #e8b04a;
	}
	.booking {
		--badge: #5aa9e6;
	}
	.listing {
		--badge: var(--bg-accent);
	}
	.alert {
		--badge: var(--bg-error, #e5484d);
	}
	li.fresh {
		animation: arrive 1.2s var(--bg-hover-ease, ease-out);
	}
	@keyframes arrive {
		from {
			background: color-mix(in srgb, var(--badge) 22%, transparent);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		li.fresh {
			animation: none;
		}
	}
	time,
	.detail,
	.from {
		color: var(--bg-ink-3);
	}
	p {
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.kind {
		font-weight: 600;
	}
	.kind {
		color: var(--badge);
	}
	.name {
		color: var(--bg-ink);
	}
</style>
