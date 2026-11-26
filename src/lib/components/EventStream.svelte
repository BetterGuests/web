<script lang="ts">
	import { countryCode, countryName } from '#lib/admin/countryCentroids.ts';
	import type { MemberEvent } from '#lib/admin/userMap.ts';
	import Icon from '#lib/components/Icon.svelte';

	interface Props {
		events: readonly MemberEvent[];
	}

	let { events }: Props = $props();

	const stamp = new Intl.DateTimeFormat('en-US', {
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false
	});

	const KIND_LABELS = { signed_in: 'SignIn', joined: 'Joined' } as const;
	const KIND_ICONS = { signed_in: 'key', joined: 'plus' } as const;

	function place(event: MemberEvent): string {
		const code = countryCode(event.country);
		const country = code ? countryName(code) : event.country;
		return [event.city, country].filter(Boolean).join(', ').toLowerCase() || 'unknown';
	}

	function device(event: MemberEvent): string {
		return [event.device, event.browser].filter(Boolean).join(' · ');
	}
</script>

<ol class="stream">
	{#each events as event, index (`${event.memberId}-${event.kind}-${event.at}-${index}`)}
		<li>
			<span class="badge {event.kind}" aria-hidden="true"
				><Icon name={KIND_ICONS[event.kind]} size={14} /></span
			>
			<time datetime={event.at}>{stamp.format(new Date(event.at))}</time>
			<p>
				<span class="kind {event.kind}">{KIND_LABELS[event.kind]}</span>
				<span class="from">from</span>
				<span class="name">{event.name}</span>
			</p>
			<p class="detail">location — "{place(event)}"</p>
			{#if device(event)}
				<p class="detail">device — "{device(event)}"</p>
			{/if}
		</li>
	{:else}
		<li class="empty">No sign-ins yet.</li>
	{/each}
</ol>

<style>
	.stream {
		display: flex;
		flex-direction: column;
		gap: 14px;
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
		padding-left: 30px;
	}
	.badge {
		position: absolute;
		top: 1px;
		left: 0;
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--badge) 18%, transparent);
		color: var(--badge);
	}
	.badge.signed_in {
		--badge: var(--live, #23a55a);
	}
	.badge.joined {
		--badge: var(--bg-accent);
	}
	li.empty {
		padding-left: 0;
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
	.kind.signed_in {
		color: var(--live, #23a55a);
	}
	.kind.joined {
		color: var(--bg-accent);
	}
	.name {
		color: var(--bg-ink);
	}
	.empty {
		color: var(--bg-ink-2);
		font-family: var(--bg-sans);
		font-size: 14px;
	}
</style>
