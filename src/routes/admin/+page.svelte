<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		ACTIVITY_LEVELS,
		activityLevel,
		byNewest,
		byRecentActivity,
		countByLevel,
		type ActivityLevel
	} from '#lib/admin/activity.ts';
	import { contributionGrid, type ContributionSeries } from '#lib/admin/contributions.ts';
	import { countryCode } from '#lib/admin/countryCentroids.ts';
	import { clusterByCountry, placeLabel, type UserMapSummary } from '#lib/admin/userMap.ts';
	import { loadUserMap } from '#lib/api/userMap.ts';
	import { Avatar, Segmented, Skeleton } from '#lib/brand/index.ts';
	import ContributionGraph from '#lib/components/ContributionGraph.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import EventStream from '#lib/components/EventStream.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import UserWorldMap from '#lib/components/UserWorldMap.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';

	const MEMBERS_SHOWN = 60;
	const RANKED_SHOWN = 8;
	const FACES_SHOWN = 12;
	const SHORTCUT_ICONS: Record<string, string> = {
		[resolve('/admin/property-proofs')]: 'shield',
		[resolve('/admin/identity-reviews')]: 'idscan',
		[resolve('/admin/stay-reports')]: 'warn',
		[resolve('/admin/listings')]: 'grid'
	};
	const SHORTCUTS = ADMIN_TABS.filter((tab) => tab.href !== resolve('/admin'));
	const LABEL_ICON = 16;
	const PERIODS = { today: 1, week: 7, month: 30 } as const;
	const PERIOD_OPTIONS = [
		{ value: 'today', label: 'Today' },
		{ value: 'week', label: 'Week' },
		{ value: 'month', label: 'Month' }
	];
	const GRAPH_OPTIONS = [
		{ value: 'signIns', label: 'Sign-ins' },
		{ value: 'joins', label: 'Joins' }
	];
	const SORT_OPTIONS = [
		{ value: 'recent', label: 'Recent' },
		{ value: 'newest', label: 'Newest' }
	];

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let summary = $state.raw<UserMapSummary | null>(null);
	let selected = $state<string | null>(null);
	let period = $state<string>('week');
	let graphSeries = $state<string>('signIns');
	let sortOrder = $state<string>('recent');
	let now = $state(Date.now());

	const clusters = $derived(summary ? clusterByCountry(summary.members) : []);
	const selectedCluster = $derived(clusters.find((cluster) => cluster.code === selected) ?? null);
	const scope = $derived(selectedCluster?.members ?? summary?.members ?? []);
	const levels = $derived(countByLevel(scope, now));
	const onlineCodes = $derived(
		new Set(
			(summary?.members ?? [])
				.filter((member) => activityLevel(member.lastActiveAt, now) === 'online')
				.map((member) => countryCode(member.country))
				.filter((code): code is string => code !== null)
		)
	);
	const events = $derived(
		(summary?.events ?? []).filter((event) => !selected || countryCode(event.country) === selected)
	);
	const ranked = $derived(
		[...scope]
			.filter((member) => member.signIns30d > 0)
			.sort((a, b) => b.signIns30d - a.signIns30d)
			.slice(0, RANKED_SHOWN)
	);
	const faces = $derived(
		byRecentActivity(scope)
			.filter((member) => activityLevel(member.lastActiveAt, now) !== 'quiet')
			.slice(0, FACES_SHOWN)
	);
	const periodDays = $derived(PERIODS[period as keyof typeof PERIODS]);
	const periodSignIns = $derived(
		(summary?.days ?? []).slice(-periodDays).reduce((sum, day) => sum + day.signIns, 0)
	);
	const grid = $derived(contributionGrid(summary?.days ?? [], graphSeries as ContributionSeries));
	const listed = $derived(
		(sortOrder === 'newest' ? byNewest(scope) : byRecentActivity(scope)).slice(0, MEMBERS_SHOWN)
	);

	const number = new Intl.NumberFormat('en-US');
	const longDay = new Intl.DateTimeFormat('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric'
	});
	const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
	const relative = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });

	function lastSeen(iso: string | null): string {
		if (!iso) return 'Never signed in';
		if (activityLevel(iso, now) === 'online') return 'Online now';
		const minutes = Math.round((Date.parse(iso) - now) / 60_000);
		if (minutes > -60) return relative.format(minutes, 'minute');
		const hours = Math.round(minutes / 60);
		if (hours > -24) return relative.format(hours, 'hour');
		return relative.format(Math.round(hours / 24), 'day');
	}

	function share(level: ActivityLevel): string {
		return scope.length ? `${(levels[level] / scope.length) * 100}%` : '0%';
	}

	function selectCountry(code: string | null) {
		selected = code;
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
		const tick = setInterval(() => {
			now = Date.now();
		}, 60_000);
		return () => {
			clearInterval(tick);
		};
	});
</script>

<DashboardPage title="Admin" area="Admin" tabs={ADMIN_TABS}>
	{#if phase === 'loading'}
		<div class="loading" aria-busy="true">
			<Skeleton height="640px" radius="22px" />
			<Skeleton height="220px" radius="22px" />
		</div>
	{:else if phase === 'error' || !summary}
		<ProfileEmpty
			image="/icons/guests.png"
			title="We could not load members"
			message="This page is only for the Better Guests team."
			actionLabel="Try again"
			onaction={load}
		/>
	{:else}
		<div class="board">
			<aside class="panel left" aria-label="Members">
				<div class="figures">
					<div>
						<h2 class="label"><Icon name="guests" size={LABEL_ICON} />Members</h2>
						<p class="big">{number.format(summary.total)}</p>
						<p class="sub">{number.format(clusters.length)} countries</p>
					</div>
					<div>
						<h2 class="label"><Icon name="plus" size={LABEL_ICON} />Joined</h2>
						<p class="big accent">{number.format(summary.joined30d)}</p>
						<p class="sub">Last 30 days</p>
					</div>
				</div>

				<h2 class="label section"><Icon name="star" size={LABEL_ICON} />Most active</h2>
				<p class="sub">Sign-ins, last 30 days</p>
				{#if ranked.length === 0}
					<p class="quiet">No sign-ins in the last 30 days.</p>
				{:else}
					<ol class="ranked">
						{#each ranked as member, index (member.id)}
							<li>
								<span class="rank">{index + 1}</span>
								<span class="avatar-wrap">
									<Avatar name={member.name} src={member.imageUrl || undefined} size="sm" />
									{#if activityLevel(member.lastActiveAt, now) === 'online'}
										<span class="online-dot" aria-hidden="true"></span>
									{/if}
								</span>
								<span class="who">
									<span class="name">{member.name}</span>
									<span class="where">{placeLabel(member)}</span>
								</span>
								<span class="tally">{number.format(member.signIns30d)}</span>
							</li>
						{/each}
					</ol>
				{/if}
			</aside>

			<section class="globe" aria-label="Globe of members">
				<UserWorldMap {clusters} {selected} live={onlineCodes} onselect={selectCountry} />
				<div class="map-chip">
					{#if selectedCluster}
						<Icon name="pin" size={LABEL_ICON} />
						<span
							><strong>{selectedCluster.name}</strong>
							{number.format(selectedCluster.members.length)}</span
						>
						<button
							type="button"
							onclick={() => {
								selectCountry(null);
							}}>Show all</button
						>
					{:else}
						<Icon name="pin" size={LABEL_ICON} />
						<span>Tap a country to filter</span>
					{/if}
				</div>
			</section>

			<aside class="panel right" aria-labelledby="stream-title">
				<header class="stream-head">
					<h2 id="stream-title" class="label">
						<Icon name="bell" size={LABEL_ICON} />Event stream
					</h2>
					<span class="sub">Read {clock.format(new Date(summary.readAt))}</span>
				</header>
				<div class="stream-scroll">
					<EventStream {events} />
				</div>
			</aside>

			<section class="panel signins" aria-labelledby="signins-title">
				<h2 id="signins-title" class="label"><Icon name="key" size={LABEL_ICON} />Sign-ins</h2>
				<p class="big">{number.format(periodSignIns)}</p>
				<div class="push">
					<Segmented
						options={PERIOD_OPTIONS}
						bind:value={period}
						label="Sign-in period"
						mode="radio"
						fullWidth={false}
					/>
				</div>
			</section>

			<section class="panel contributions" aria-labelledby="graph-title">
				<header>
					<h2 id="graph-title" class="label">
						<Icon name="cal" size={LABEL_ICON} />
						{number.format(grid.total)}
						{graphSeries === 'joins' ? 'joins' : 'sign-ins'} in the last year
					</h2>
					<Segmented
						options={GRAPH_OPTIONS}
						bind:value={graphSeries}
						label="Graph"
						mode="radio"
						fullWidth={false}
					/>
				</header>
				<ContributionGraph {grid} noun={graphSeries === 'joins' ? 'joins' : 'sign-ins'} />
			</section>

			<section class="panel online" aria-labelledby="online-title">
				<h2 id="online-title" class="label">
					<span class="dot" aria-hidden="true"></span>Online now
				</h2>
				<p class="big">{number.format(levels.online)}</p>
				{#if faces.length > 0}
					<ul class="faces" aria-label="Recently active members">
						{#each faces as member (member.id)}
							<li class:live={activityLevel(member.lastActiveAt, now) === 'online'}>
								<Avatar
									name={member.name}
									src={member.imageUrl || undefined}
									size="sm"
									label="{member.name}, {lastSeen(member.lastActiveAt)}"
								/>
							</li>
						{/each}
					</ul>
				{/if}
				<div class="mix-bar" aria-hidden="true">
					{#each ACTIVITY_LEVELS as { level } (level)}
						{#if levels[level] > 0}
							<span class="seg {level}" style:width={share(level)}></span>
						{/if}
					{/each}
				</div>
				<ul class="legend">
					{#each ACTIVITY_LEVELS as { level, label } (level)}
						<li>
							<span class="swatch {level}" aria-hidden="true"></span>
							<span class="legend-label">{label}</span>
							<span class="legend-count">{number.format(levels[level])}</span>
						</li>
					{/each}
				</ul>
			</section>
		</div>

		<section class="panel people" aria-labelledby="people-title">
			<header>
				<h2 id="people-title" class="title">
					<Icon name={selectedCluster ? 'pin' : 'globe'} size={20} />
					{selectedCluster ? selectedCluster.name : 'Everyone'}
					<span class="count">{number.format(scope.length)}</span>
				</h2>
				<Segmented
					options={SORT_OPTIONS}
					bind:value={sortOrder}
					label="Sort members"
					mode="radio"
					fullWidth={false}
				/>
			</header>
			<ul class="list">
				{#each listed as member (member.id)}
					{@const level = activityLevel(member.lastActiveAt, now)}
					<li>
						<span class="avatar-wrap">
							<Avatar name={member.name} src={member.imageUrl || undefined} size="sm" />
							{#if level === 'online'}<span class="online-dot" aria-hidden="true"></span>{/if}
						</span>
						<span class="who">
							<span class="name">{member.name}</span>
							<span class="where">{placeLabel(member)}</span>
						</span>
						<span class="when">
							<span class="ago {level}">{lastSeen(member.lastActiveAt)}</span>
							<span>Joined {longDay.format(new Date(member.joinedAt))}</span>
						</span>
					</li>
				{/each}
			</ul>
			{#if scope.length > listed.length}
				<p class="note">Showing {MEMBERS_SHOWN} of {number.format(scope.length)}.</p>
			{/if}
		</section>

		<p class="note">
			Everything here comes from Clerk. Places are each member’s latest sign-in, placed by country.
			Sign-ins come from each member’s last 100 Clerk sessions, so heavy users may be undercounted.
			The sign-in count and graph cover everyone, even with a country picked.
			{#if summary.unplaced > 0}
				{number.format(summary.unplaced)} with no sign-in location {summary.unplaced === 1
					? 'is'
					: 'are'} left off the globe.
			{/if}
			{#if summary.truncated}
				Only the newest {number.format(summary.members.length)} members are included.
			{/if}
		</p>

		<nav class="shortcuts" aria-label="Admin tools">
			{#each SHORTCUTS as shortcut (shortcut.href)}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={shortcut.href}
					><Icon name={SHORTCUT_ICONS[shortcut.href] ?? 'more'} size={18} />{shortcut.label}</a
				>
			{/each}
		</nav>
	{/if}
</DashboardPage>

<style>
	.loading {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.board {
		--live: #23a55a;
		display: grid;
		grid-template-columns: 290px minmax(0, 1fr) 330px;
		grid-template-rows: clamp(560px, 70vh, 780px) auto;
		grid-template-areas:
			'left globe right'
			'signins contributions online';
		gap: 14px;
	}
	.panel {
		--live: #23a55a;
		display: flex;
		flex-direction: column;
		min-width: 0;
		padding: 20px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.left {
		grid-area: left;
		overflow: hidden;
	}
	.globe {
		position: relative;
		grid-area: globe;
	}
	.right {
		grid-area: right;
		overflow: hidden;
	}
	.signins {
		grid-area: signins;
	}
	.contributions {
		grid-area: contributions;
	}
	.online {
		grid-area: online;
	}
	.push {
		margin-top: auto;
		padding-top: 16px;
	}

	.label {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		color: var(--bg-ink);
		font-size: 15px;
		font-weight: 600;
	}
	.label :global(.icon),
	.title :global(.icon),
	.map-chip :global(.icon) {
		flex: 0 0 auto;
		color: var(--bg-ink-3);
	}
	.label.section {
		margin-top: 28px;
	}
	.big {
		margin: 6px 0 2px;
		font-size: 48px;
		font-weight: 300;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.02em;
		line-height: 1;
	}
	.big.accent {
		color: var(--bg-accent);
	}
	.sub {
		margin: 0;
		color: var(--bg-ink-3);
		font-size: 12px;
	}
	.figures {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.figures .big {
		font-size: 40px;
	}

	.ranked {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 12px -8px 0;
		padding: 0;
		overflow-y: auto;
		list-style: none;
	}
	.ranked li {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px;
		border-radius: 12px;
		background: color-mix(in srgb, var(--bg-sunken) 55%, transparent);
	}
	.rank {
		width: 16px;
		color: var(--bg-ink-3);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
	.tally {
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.map-chip {
		position: absolute;
		top: 14px;
		left: 14px;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 6px 6px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	.map-chip span:last-child {
		padding-right: 8px;
		color: var(--bg-ink-2);
	}
	.map-chip button {
		padding: 6px 12px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		color: var(--bg-on-primary);
		font: inherit;
		font-weight: 500;
		cursor: pointer;
	}
	.map-chip button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	.stream-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 16px;
	}
	.stream-scroll {
		flex: 1 1 auto;
		min-height: 0;
		overflow-y: auto;
		mask-image: linear-gradient(to bottom, black 85%, transparent);
	}

	.contributions header,
	.people header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 16px;
	}

	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--live);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--live) 25%, transparent);
	}
	.faces {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 10px 0 16px;
		padding: 0;
		list-style: none;
	}
	.faces li {
		display: flex;
		border-radius: 50%;
	}
	.faces li.live {
		box-shadow: 0 0 0 2px var(--live);
	}
	.mix-bar {
		display: flex;
		gap: 3px;
		height: 10px;
		margin-top: auto;
		overflow: hidden;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.seg,
	.swatch {
		background: var(--level);
	}
	.seg.online,
	.swatch.online {
		--level: var(--live);
	}
	.seg.today,
	.swatch.today {
		--level: var(--bg-primary);
	}
	.seg.week,
	.swatch.week {
		--level: color-mix(in srgb, var(--bg-primary) 65%, transparent);
	}
	.seg.month,
	.swatch.month {
		--level: color-mix(in srgb, var(--bg-primary) 35%, transparent);
	}
	.seg.quiet,
	.swatch.quiet {
		--level: var(--bg-hairline);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 16px;
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
		font-size: 12px;
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.swatch {
		width: 9px;
		height: 9px;
		border-radius: 3px;
	}
	.legend-label {
		color: var(--bg-ink-2);
	}
	.legend-count {
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.people {
		margin-top: 14px;
	}
	.title {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 19px;
		font-weight: 600;
	}
	.count {
		padding: 2px 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		font-size: 14px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}
	.list {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: 2px 16px;
		max-height: 520px;
		margin: 0 -8px;
		padding: 0;
		overflow-y: auto;
		list-style: none;
	}
	.list li {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 8px;
		border-radius: 14px;
	}
	.list li:hover {
		background: var(--bg-sunken);
	}
	.avatar-wrap {
		position: relative;
		flex: 0 0 auto;
		display: flex;
	}
	.online-dot {
		position: absolute;
		right: -1px;
		bottom: -1px;
		width: 11px;
		height: 11px;
		border: 2px solid var(--bg-card);
		border-radius: 50%;
		background: var(--live);
	}
	.who,
	.when {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.who {
		flex: 1 1 auto;
	}
	.name {
		overflow: hidden;
		font-weight: 500;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.where,
	.when {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.where {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.when {
		flex: 0 0 auto;
		align-items: flex-end;
		text-align: right;
	}
	.ago.online {
		color: var(--live);
		font-weight: 600;
	}
	.ago.today {
		color: var(--bg-ink);
	}
	.ago.quiet {
		color: var(--bg-ink-3);
	}
	.quiet {
		margin: 12px 0 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}

	.note {
		max-width: 80ch;
		margin: 12px 0 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.5;
	}
	.shortcuts {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 20px;
	}
	.shortcuts a {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 10px 18px 10px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font-weight: 500;
		text-decoration: none;
	}
	.shortcuts a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	@media (max-width: 1180px) {
		.board {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			grid-template-rows: auto;
			grid-template-areas:
				'globe globe'
				'left right'
				'contributions contributions'
				'signins online';
		}
		.globe {
			height: 560px;
		}
		.left,
		.right {
			max-height: 560px;
		}
	}
	@media (max-width: 700px) {
		.board {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas:
				'globe'
				'signins'
				'online'
				'contributions'
				'left'
				'right';
		}
		.globe {
			height: 420px;
		}
	}
</style>
