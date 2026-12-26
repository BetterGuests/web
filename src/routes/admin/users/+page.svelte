<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { activityLevel, byRecentActivity } from '#lib/admin/activity.ts';
	import { placeLabel, searchMembers, type UserMapSummary } from '#lib/admin/userMap.ts';
	import { loadUserMap } from '#lib/api/userMap.ts';
	import { Avatar, Button, Skeleton, TextField } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';

	const ROWS_PER_PAGE = 100;
	const SKELETON_ROWS = 8;

	const number = new Intl.NumberFormat('en-US');
	const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let summary = $state.raw<UserMapSummary | null>(null);
	let query = $state('');
	let rowLimit = $state(ROWS_PER_PAGE);
	let now = $state(Date.now());

	const members = $derived(byRecentActivity(summary?.members ?? []));
	const matches = $derived(searchMembers(members, query));
	const shown = $derived(matches.slice(0, rowLimit));
	const countLabel = $derived.by(() => {
		if (query.trim()) return `${number.format(matches.length)} of ${people(members.length)}`;
		if (summary?.truncated) {
			return `Showing the newest ${number.format(members.length)} of ${people(summary.total)}`;
		}
		return people(members.length);
	});

	function people(count: number): string {
		return `${number.format(count)} ${count === 1 ? 'user' : 'users'}`;
	}

	function lastActive(at: string | null): string {
		if (!at) return 'Never';
		const level = activityLevel(at, now);
		if (level === 'online') return 'Online now';
		if (level === 'today') return 'Last 24 hours';
		return day.format(new Date(at));
	}

	async function load() {
		phase = 'loading';
		try {
			summary = await loadUserMap();
			now = Date.now();
			phase = 'ready';
		} catch {
			phase = 'error';
		}
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Users" area="Admin" tabs={ADMIN_TABS}>
	{#if phase === 'loading'}
		<div class="bg-state-fill frame" aria-busy="true" aria-label="Loading users">
			{#each { length: SKELETON_ROWS }, index (index)}
				<div class="skeleton-row">
					<Skeleton width="44px" height="44px" radius="var(--bg-radius-pill)" />
					<Skeleton width="min(240px, 60%)" height="16px" />
				</div>
			{/each}
		</div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/guests.png"
			title="We could not load the users"
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if members.length === 0}
		<ProfileEmpty image="/icons/guests.png" title="No users yet" />
	{:else}
		<div class="tools">
			<div class="search">
				<TextField
					label="Search by name or place"
					autocomplete="off"
					bind:value={query}
					oninput={() => (rowLimit = ROWS_PER_PAGE)}
				/>
			</div>
			<p class="meta" role="status">{countLabel}</p>
		</div>
		{#if matches.length === 0}
			<ProfileEmpty
				image="/icons/binoculars.png"
				title="No users match"
				actionLabel="Clear search"
				onaction={() => (query = '')}
			/>
		{:else}
			<div class="frame">
				<table>
					<thead>
						<tr>
							<th scope="col">User</th>
							<th scope="col">Location</th>
							<th scope="col">Joined</th>
							<th scope="col">Last active</th>
							<th scope="col" class="number">Sign-ins, 30 days</th>
						</tr>
					</thead>
					<tbody>
						{#each shown as member (member.id)}
							<tr>
								<td>
									<div class="person">
										<Avatar name={member.name} src={member.imageUrl || undefined} size="sm" />
										<a class="open" href={resolve('/users/[id]', { id: member.accountId })}
											>{member.name}</a
										>
									</div>
								</td>
								<td class="meta">{placeLabel(member)}</td>
								<td class="meta date">{day.format(new Date(member.joinedAt))}</td>
								<td class="meta date">
									{#if activityLevel(member.lastActiveAt, now) === 'online'}
										<span class="dot" aria-hidden="true"></span>
									{/if}
									{lastActive(member.lastActiveAt)}
								</td>
								<td class="number">
									{member.hasHistory ? number.format(member.signIns30d) : '–'}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{#if matches.length > shown.length}
				<div class="more">
					<Button size="md" variant="secondary" onclick={() => (rowLimit += ROWS_PER_PAGE)}>
						Show more
					</Button>
				</div>
			{/if}
		{/if}
	{/if}
</DashboardPage>

<style>
	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 20px;
	}
	.search {
		flex: 0 1 380px;
		min-width: min(260px, 100%);
	}
	.frame {
		flex: none;
		min-width: 0;
		overflow-x: auto;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.skeleton-row {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.skeleton-row:last-child {
		border-bottom: 0;
	}
	table {
		width: 100%;
		min-width: 760px;
		border-collapse: collapse;
		font-size: 15px;
	}
	th {
		padding: 14px 16px;
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 500;
		text-align: left;
		white-space: nowrap;
		border-bottom: 1px solid var(--bg-hairline);
	}
	td {
		padding: 12px 16px;
		vertical-align: middle;
		border-bottom: 1px solid var(--bg-hairline);
	}
	tbody tr {
		position: relative;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	tbody tr:hover {
		background: var(--bg-sunken);
	}
	tbody tr:last-child td {
		border-bottom: 0;
	}
	tbody tr:has(.open:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.person {
		display: flex;
		align-items: center;
		gap: 14px;
		min-width: 0;
	}
	.open {
		color: inherit;
		font-weight: 600;
		text-decoration: none;
		overflow-wrap: anywhere;
	}
	.open::after {
		position: absolute;
		inset: 0;
		content: '';
	}
	.open:focus-visible {
		outline: none;
	}
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.date {
		white-space: nowrap;
	}
	.dot {
		display: inline-block;
		width: 8px;
		height: 8px;
		margin-right: 6px;
		border-radius: 50%;
		background: #23a55a;
	}
	th.number,
	.number {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.more {
		display: flex;
		justify-content: center;
	}
</style>
