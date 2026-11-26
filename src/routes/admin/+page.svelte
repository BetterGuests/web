<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		ACTIVITY_LEVELS,
		activityLevel,
		byRecentActivity,
		countByLevel,
		type ActivityLevel
	} from '#lib/admin/activity.ts';
	import { locateCities, savedCitySpots } from '#lib/admin/cityPlaces.ts';
	import { contributionGrid, yearOfDays } from '#lib/admin/contributions.ts';
	import type { Coordinates } from '#lib/admin/countryCentroids.ts';
	import {
		FEED_FILTERS,
		KIND_INFO,
		freshEvents,
		inCategory,
		mergeFeed,
		newestTeamTime,
		type FeedCategory,
		type FeedEvent,
		type MemberPlaces,
		type TeamEvent
	} from '#lib/admin/feed.ts';
	import type { GlobeEffect } from '#lib/admin/globeEffects.ts';
	import { cityKey, cityPoints, placeLabel, type UserMapSummary } from '#lib/admin/userMap.ts';
	import { loadTeamEvents } from '#lib/api/teamEvents.ts';
	import { listPopularListings } from '#lib/api/cancellations.ts';
	import { loadUserMap } from '#lib/api/userMap.ts';
	import { Avatar, Segmented, Skeleton } from '#lib/brand/index.ts';
	import ContributionGraph from '#lib/components/ContributionGraph.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import EventStream from '#lib/components/EventStream.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import UserWorldMap from '#lib/components/UserWorldMap.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import type { PopularListing } from '#lib/trips/types.ts';

	const FACES_SHOWN = 6;
	const LABEL_ICON = 16;
	const EDGE = 16;
	const GAP = 12;
	const LEFT_WIDTH = 300;
	const RIGHT_WIDTH = 340;
	const BOTTOM_HEIGHT = 244;
	const HEADING_SPACE = 64;
	const WIDE_LAYOUT = '(min-width: 1100px)';
	const PERIOD_LEVELS: Record<string, readonly ActivityLevel[]> = {
		today: ['online', 'today'],
		week: ['online', 'today', 'week'],
		month: ['online', 'today', 'week', 'month']
	};
	const TEAM_POLL_MS = 15_000;
	const MEMBER_POLL_MS = 60_000;
	const FRESH_MS = 4_000;
	const EFFECT_SPACING_MS = 700;
	const REPLAYED_EVENTS = 5;
	const REPLAY_WINDOW_MS = 24 * 60 * 60 * 1000;
	const KEPT_TEAM_EVENTS = 300;
	const PERIOD_OPTIONS = [
		{ value: 'today', label: 'Today' },
		{ value: 'week', label: 'Week' },
		{ value: 'month', label: 'Month' }
	];

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let summary = $state.raw<UserMapSummary | null>(null);
	let located = $state.raw<ReadonlyMap<string, Coordinates>>(new Map());
	let inView = $state.raw<ReadonlySet<string> | null>(null);
	let popular = $state.raw<PopularListing[] | null>(null);
	let popularFailed = $state(false);
	let period = $state<string>('week');
	let wide = $state(true);
	let now = $state(Date.now());
	let teamEvents = $state.raw<TeamEvent[]>([]);
	let feedFilter = $state<'all' | FeedCategory>('all');
	let freshIds = $state.raw<ReadonlySet<string>>(new Set());
	let celebrate = $state<(effect: GlobeEffect) => void>();

	const members = $derived(summary?.members ?? []);
	const scope = $derived(
		inView ? members.filter((member) => inView?.has(cityKey(member) ?? '')) : members
	);
	const points = $derived(cityPoints(members, located));
	const levels = $derived(countByLevel(scope, now));
	const liveKeys = $derived(
		new Set(
			members
				.filter((member) => activityLevel(member.lastActiveAt, now) === 'online')
				.map((member) => cityKey(member))
				.filter((key): key is string => key !== null)
		)
	);
	const spotByKey = $derived(new Map(points.map((point) => [point.key, point.spot])));
	const places: MemberPlaces = {
		spotOf: (member) => spotByKey.get(cityKey(member) ?? '') ?? null,
		keyOf: cityKey,
		placeOf: placeLabel
	};
	const feed = $derived(mergeFeed(teamEvents, summary?.events ?? [], members, places));
	const citiesInView = $derived(new Set([...(inView ?? [])].map((key) => key.split('|')[0] ?? '')));
	const events = $derived(
		feed.filter(
			(event) =>
				inCategory(event, feedFilter) &&
				(!inView ||
					(event.placeKey
						? inView.has(event.placeKey)
						: citiesInView.has(event.place.toLowerCase())))
		)
	);
	const faces = $derived(
		byRecentActivity(scope)
			.filter((member) => activityLevel(member.lastActiveAt, now) !== 'quiet')
			.slice(0, FACES_SHOWN)
	);
	const activeInPeriod = $derived(
		(PERIOD_LEVELS[period] ?? []).reduce((sum, level) => sum + levels[level], 0)
	);
	const today = $derived(new Date(now).toISOString().slice(0, 10));
	const grid = $derived(contributionGrid(yearOfDays(summary?.days ?? [], today)));
	const busiestDay = $derived(
		grid.busiest
			? new Intl.DateTimeFormat('en-US', {
					month: 'short',
					day: 'numeric',
					timeZone: 'UTC'
				}).format(new Date(`${grid.busiest.date}T00:00:00Z`))
			: null
	);
	const mapPadding = $derived(
		wide
			? {
					top: HEADING_SPACE,
					right: EDGE + RIGHT_WIDTH + GAP,
					bottom: EDGE + BOTTOM_HEIGHT + GAP,
					left: EDGE + LEFT_WIDTH + GAP
				}
			: { top: 0, right: 0, bottom: 0, left: 0 }
	);

	const number = new Intl.NumberFormat('en-US');
	const stars = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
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

	function showView(keys: ReadonlySet<string> | null) {
		inView = keys;
	}

	function announce(arrived: readonly FeedEvent[]) {
		if (arrived.length === 0) return;
		freshIds = new Set(arrived.map((event) => event.id));
		setTimeout(() => {
			freshIds = new Set();
		}, FRESH_MS);
		arrived
			.filter((event) => event.spot)
			.forEach((event, index) => {
				setTimeout(() => {
					if (!event.spot) return;
					const info = KIND_INFO[event.kind];
					celebrate?.({
						to: event.spot,
						from: event.from,
						tone: info.tone,
						firework: info.firework
					});
				}, index * EFFECT_SPACING_MS);
			});
	}

	async function loadTeam() {
		try {
			teamEvents = await loadTeamEvents();
		} catch {
			teamEvents = [];
		}
	}

	async function pollTeam() {
		try {
			const incoming = await loadTeamEvents(newestTeamTime(teamEvents));
			const arrived = freshEvents(teamEvents, incoming);
			if (arrived.length === 0) return;
			teamEvents = [...arrived, ...teamEvents].slice(0, KEPT_TEAM_EVENTS);
			announce(mergeFeed(arrived, [], members, places));
		} catch {
			return;
		}
	}

	async function pollMembers() {
		try {
			const known = new Set(feed.map((event) => event.id));
			summary = await loadUserMap();
			announce(
				mergeFeed([], summary.events, summary.members, places).filter(
					(event) => !known.has(event.id)
				)
			);
		} catch {
			return;
		}
	}

	function replayRecent() {
		const cutoff = Date.now() - REPLAY_WINDOW_MS;
		announce(
			feed
				.filter((event) => event.spot && Date.parse(event.at) >= cutoff)
				.slice(0, REPLAYED_EVENTS)
				.reverse()
		);
	}

	async function loadPopular() {
		try {
			popular = await listPopularListings();
			popularFailed = false;
		} catch {
			popularFailed = true;
		}
	}

	async function placeCities(signal: AbortSignal) {
		const keys = [...new Set(members.map(cityKey).filter((key): key is string => key !== null))];
		located = await locateCities(keys, signal);
	}

	async function load(signal: AbortSignal) {
		phase = 'loading';
		try {
			summary = await loadUserMap();
			now = Date.now();
			phase = 'ready';
			await placeCities(signal);
		} catch {
			if (!summary) phase = 'error';
		}
	}

	let controller = new AbortController();

	function retry() {
		controller.abort();
		controller = new AbortController();
		void load(controller.signal);
	}

	onMount(() => {
		located = savedCitySpots();
		const layout = window.matchMedia(WIDE_LAYOUT);
		const relayout = () => {
			wide = layout.matches;
		};
		relayout();
		layout.addEventListener('change', relayout);
		void Promise.all([load(controller.signal), loadTeam()]).then(replayRecent);
		void loadPopular();
		const teamPoll = setInterval(() => {
			void pollTeam();
		}, TEAM_POLL_MS);
		const memberPoll = setInterval(() => {
			void pollMembers();
		}, MEMBER_POLL_MS);
		const tick = setInterval(() => {
			now = Date.now();
		}, 60_000);
		return () => {
			controller.abort();
			clearInterval(tick);
			clearInterval(teamPoll);
			clearInterval(memberPoll);
			layout.removeEventListener('change', relayout);
		};
	});
</script>

<DashboardPage title="Admin Dashboard" area="Admin" tabs={ADMIN_TABS} fullBleed>
	<div
		class="backdrop"
		style:--edge="{EDGE}px"
		style:--gap="{GAP}px"
		style:--left="{LEFT_WIDTH}px"
		style:--right="{RIGHT_WIDTH}px"
		style:--bottom="{BOTTOM_HEIGHT}px"
	>
		<UserWorldMap {points} live={liveKeys} padding={mapPadding} onview={showView} bind:celebrate />
	</div>

	{#if phase === 'loading'}
		<div class="board loading" aria-busy="true">
			<div class="left"><Skeleton height="100%" radius="10px" /></div>
			<div class="right"><Skeleton height="100%" radius="10px" /></div>
		</div>
	{:else if phase === 'error' || !summary}
		<div class="panel failed">
			<ProfileEmpty
				image="/icons/guests.png"
				title="We could not load members"
				message="This page is only for the Better Guests team."
				actionLabel="Try again"
				onaction={retry}
			/>
		</div>
	{:else}
		<div
			class="board"
			style:--left="{LEFT_WIDTH}px"
			style:--right="{RIGHT_WIDTH}px"
			style:--bottom="{BOTTOM_HEIGHT}px"
			style:--gap="{GAP}px"
		>
			<aside class="panel left" aria-labelledby="popular-title">
				<h2 id="popular-title" class="label">
					<Icon name="star" size={LABEL_ICON} />Most popular listings
				</h2>
				{#if popularFailed}
					<p class="quiet">We could not load listings.</p>
				{:else if popular === null}
					<div class="listing-skeleton" aria-busy="true">
						<Skeleton height="56px" radius="6px" />
						<Skeleton height="56px" radius="6px" />
						<Skeleton height="56px" radius="6px" />
					</div>
				{:else if popular.length === 0}
					<p class="quiet">No published listings yet.</p>
				{:else}
					<ol class="ranked">
						{#each popular as listing, index (listing.listingId)}
							<li>
								<a href={resolve('/stays/[id]', { id: listing.listingId })}>
									<span class="rank">{index + 1}</span>
									<span class="thumb">
										{#if listing.coverPhotoUrl}
											<img src={listing.coverPhotoUrl} alt="" loading="lazy" />
										{:else}
											<Icon name="bed" size={18} />
										{/if}
									</span>
									<span class="who">
										<span class="name">{listing.title}</span>
										<span class="where"
											>{[listing.hostName, listing.city].filter(Boolean).join(' · ')}</span
										>
									</span>
									<span class="tally">
										<span>{number.format(listing.bookings)}</span>
										{#if listing.reviews > 0}
											<span class="rating"
												><Icon name="star" size={11} />{stars.format(listing.rating)}</span
											>
										{/if}
									</span>
								</a>
							</li>
						{/each}
					</ol>
				{/if}
				{#if summary.unplaced > 0 || summary.truncated}
					<p class="sub footnote">
						{#if summary.unplaced > 0}
							{number.format(summary.unplaced)}
							{summary.unplaced === 1
								? 'member without a sign-in location is'
								: 'members without a sign-in location are'} not on the globe.
						{/if}
						{#if summary.truncated}
							The globe shows the newest {number.format(summary.members.length)} members.
						{/if}
					</p>
				{/if}
			</aside>

			<div class="center">
				<div class="timeframe">
					<Segmented
						options={PERIOD_OPTIONS}
						bind:value={period}
						label="Time frame"
						mode="radio"
						fullWidth={false}
					/>
				</div>
			</div>

			<aside class="panel right" aria-labelledby="stream-title">
				<header class="stream-head">
					<h2 id="stream-title" class="label">
						<Icon name="bell" size={LABEL_ICON} />Event stream
					</h2>
					<span class="sub">Read {clock.format(new Date(summary.readAt))}</span>
				</header>
				<label class="stream-filter">
					<span class="visually-hidden">Show</span>
					<select bind:value={feedFilter}>
						{#each FEED_FILTERS as option (option.value)}
							<option value={option.value}>{option.label}</option>
						{/each}
					</select>
				</label>
				<div class="stream-scroll">
					<EventStream {events} fresh={freshIds} />
				</div>
			</aside>

			<section class="panel active" aria-labelledby="active-title">
				<h2 id="active-title" class="label">
					<Icon name="profile" size={LABEL_ICON} />Active members
				</h2>
				<p class="big">{number.format(activeInPeriod)}</p>
				<p class="sub">
					of {number.format(scope.length)}{inView ? ' in view' : ''}
				</p>
			</section>

			<section class="panel monitor" aria-labelledby="monitor-title">
				<header>
					<h2 id="monitor-title" class="label">
						<Icon name="cal" size={LABEL_ICON} />Activity
					</h2>
					<span class="sub">
						Members active each day, last 12 months{busiestDay
							? ` · busiest ${busiestDay} (${grid.busiest?.count ?? 0})`
							: ''}
					</span>
				</header>
				<ContributionGraph {grid} noun="active members" />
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
	{/if}
</DashboardPage>

<style>
	.backdrop {
		position: absolute;
		inset: 0;
		z-index: 0;
	}
	.backdrop :global(.maplibregl-ctrl-bottom-right) {
		right: calc(var(--edge) + var(--right) + var(--gap));
		bottom: calc(var(--edge) + var(--bottom) + var(--gap));
	}

	.board {
		--live: #23a55a;
		position: relative;
		z-index: 1;
		display: grid;
		flex: 1 1 auto;
		grid-template-columns: var(--left) minmax(0, 1fr) var(--right);
		grid-template-rows: minmax(420px, 1fr) var(--bottom);
		grid-template-areas:
			'left center right'
			'active monitor online';
		gap: var(--gap);
		min-height: 0;
		pointer-events: none;
	}
	.board.loading {
		grid-template-columns: 300px minmax(0, 1fr) 340px;
		grid-template-rows: 1fr;
		grid-template-areas: 'left . right';
		gap: 12px;
	}
	.panel {
		--live: #23a55a;
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
		padding: 18px;
		border: 1px solid color-mix(in srgb, var(--bg-ink) 9%, transparent);
		border-radius: 10px;
		background: color-mix(in srgb, var(--bg-card) 58%, transparent);
		box-shadow: 0 8px 32px rgb(0 0 0 / 0.18);
		-webkit-backdrop-filter: blur(20px) saturate(1.4);
		backdrop-filter: blur(20px) saturate(1.4);
		pointer-events: auto;
	}
	.panel.failed {
		position: relative;
		z-index: 1;
		align-self: center;
		width: min(520px, 100%);
	}
	.left {
		grid-area: left;
		overflow: hidden;
	}
	.right {
		grid-area: right;
		overflow: hidden;
	}
	.active {
		grid-area: active;
	}
	.monitor {
		grid-area: monitor;
		overflow: hidden;
	}
	.online {
		grid-area: online;
	}
	.center {
		position: relative;
		grid-area: center;
	}
	.timeframe {
		position: absolute;
		bottom: 0;
		left: 0;
		pointer-events: auto;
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
	.label :global(.icon) {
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
	.footnote {
		margin-top: auto;
		padding-top: 12px;
		line-height: 1.4;
	}

	.ranked {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-height: 0;
		margin: 12px -6px 0;
		padding: 0;
		overflow-y: auto;
		list-style: none;
	}
	.ranked a {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 7px 6px;
		border-radius: 6px;
		background: color-mix(in srgb, var(--bg-sunken) 45%, transparent);
		color: inherit;
		text-decoration: none;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.ranked a:hover {
		background: var(--bg-sunken);
	}
	.ranked a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.thumb {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: 44px;
		height: 44px;
		overflow: hidden;
		border-radius: 6px;
		background: var(--bg-sunken);
		color: var(--bg-ink-3);
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.rating {
		display: flex;
		align-items: center;
		gap: 2px;
		color: var(--bg-ink-3);
		font-size: 11px;
		font-weight: 500;
	}
	.listing-skeleton {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-top: 12px;
	}
	.rank {
		width: 16px;
		color: var(--bg-ink-3);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
	.tally {
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		align-items: flex-end;
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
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
	.who {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-width: 0;
	}
	.name,
	.where {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.name {
		font-weight: 500;
	}
	.where {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.quiet {
		margin: 12px 0 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}

	.stream-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 16px;
	}
	.stream-filter {
		display: block;
		margin: -4px 0 14px;
	}
	.stream-filter select {
		box-sizing: border-box;
		width: 100%;
		padding: 9px 12px;
		border: 1px solid color-mix(in srgb, var(--bg-ink) 12%, transparent);
		border-radius: 10px;
		background: color-mix(in srgb, var(--bg-ground) 60%, transparent);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		cursor: pointer;
	}
	.stream-filter select:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.stream-scroll {
		flex: 1 1 auto;
		min-height: 0;
		overflow-y: auto;
		mask-image: linear-gradient(to bottom, black 85%, transparent);
	}

	.monitor header {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 12px;
		margin-bottom: 12px;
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
		margin: 10px 0 12px;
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
		height: 8px;
		margin-top: auto;
		overflow: hidden;
		border-radius: 2px;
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
		gap: 6px 14px;
		margin: 10px 0 0;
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
		border-radius: 2px;
	}
	.legend-label {
		color: var(--bg-ink-2);
	}
	.legend-count {
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	@media (max-width: 1099px) {
		.backdrop {
			position: relative;
			inset: auto;
			height: 440px;
			overflow: hidden;
			border-radius: 10px;
		}
		.backdrop :global(.maplibregl-ctrl-bottom-right) {
			right: 0;
			bottom: 0;
		}
		.board,
		.board.loading {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto;
			grid-template-areas:
				'center'
				'active'
				'online'
				'monitor'
				'left'
				'right';
			pointer-events: auto;
		}
		.center {
			display: flex;
		}
		.timeframe {
			position: static;
		}
		.left,
		.right {
			max-height: 520px;
		}
	}
</style>
