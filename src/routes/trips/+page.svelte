<script lang="ts">
	import { page } from '$app/state';
	import Footer from '#lib/components/Footer.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';

	const TRIP_TABS = [
		{ value: 'upcoming', label: 'Upcoming' },
		{ value: 'past', label: 'Past' }
	];

	let tripsTab = $state('upcoming');
	let tripsMenuOpen = $state(false);
	let tripsMenu = $state<HTMLDivElement>();
	const tripsLabel = $derived(TRIP_TABS.find((tab) => tab.value === tripsTab)?.label);

	$effect(() => {
		const anchor = page.url.hash.slice(1);
		if (TRIP_TABS.some((tab) => tab.value === anchor)) tripsTab = anchor;
	});

	function pickTrips(value: string) {
		tripsTab = value;
		tripsMenuOpen = false;
	}

	function closeTripsMenuOnOutside(event: PointerEvent) {
		if (tripsMenuOpen && tripsMenu && !tripsMenu.contains(event.target as Node)) {
			tripsMenuOpen = false;
		}
	}

	function closeTripsMenuOnEscape(event: KeyboardEvent) {
		if (event.key === 'Escape') tripsMenuOpen = false;
	}
</script>

<svelte:head>
	<title>Trips · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<svelte:window onpointerdown={closeTripsMenuOnOutside} onkeydown={closeTripsMenuOnEscape} />

<div class="shell">
	<SiteBar />
	<main class="trips-page">
		<header class="head">
			<h3 class="heading">Trips</h3>
			<div class="trips-menu" bind:this={tripsMenu}>
				<button
					type="button"
					class="trips-title"
					aria-haspopup="listbox"
					aria-expanded={tripsMenuOpen}
					onclick={() => {
						tripsMenuOpen = !tripsMenuOpen;
					}}
				>
					<span>{tripsLabel}</span>
					<span class="trips-caret" class:open={tripsMenuOpen} aria-hidden="true"></span>
				</button>
				{#if tripsMenuOpen}
					<ul class="trips-options" role="listbox" aria-label="Trips">
						{#each TRIP_TABS as tab (tab.value)}
							<li role="presentation">
								<button
									type="button"
									role="option"
									aria-selected={tab.value === tripsTab}
									class="trips-option"
									class:on={tab.value === tripsTab}
									onclick={() => {
										pickTrips(tab.value);
									}}
								>
									{tab.label}
									{#if tab.value === tripsTab}<Icon name="check" size={18} />{/if}
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</header>
		<div class="trips">
			{#if tripsTab === 'upcoming'}
				<ProfileEmpty
					minHeight="80vh"
					image="/icons/leather-suitcase.png"
					title="No upcoming trips"
					message="When you book a stay, your dates, door code and host live here."
					actionLabel="Find a stay"
					href="/"
				/>
			{:else}
				<ProfileEmpty
					minHeight="80vh"
					image="/icons/leather-suitcase.png"
					title="No past trips"
					message="Stays you have finished will be listed here."
					reserveAction
				/>
			{/if}
		</div>
	</main>
	<div class="foot">
		<Footer />
	</div>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.shell {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}
	.trips-page {
		box-sizing: border-box;
		width: 100%;
		padding: 32px var(--bg-page-x) 64px;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 4px;
		margin-bottom: 8px;
	}
	.heading {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
	.foot {
		box-sizing: border-box;
		width: 100%;
		padding: 0 var(--bg-page-x) 16px;
	}
	.trips {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.trips-menu {
		position: relative;
	}
	.trips-title {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 6px 14px;
		border: 0;
		border-radius: 999px;
		background: none;
		color: var(--bg-ink-2);
		font: inherit;
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
		cursor: pointer;
		transition:
			color 150ms ease-out,
			background 150ms ease-out;
	}
	.trips-title:hover,
	.trips-title[aria-expanded='true'] {
		background: var(--bg-sunken);
		color: var(--bg-ink);
	}
	.trips-title:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.trips-caret {
		width: 8px;
		height: 8px;
		margin-top: -4px;
		border-right: 2px solid currentColor;
		border-bottom: 2px solid currentColor;
		transform: rotate(45deg);
		transition: transform 200ms ease-out;
	}
	.trips-caret.open {
		margin-top: 4px;
		transform: rotate(225deg);
	}
	.trips-options {
		position: absolute;
		top: calc(100% + 10px);
		left: 0;
		z-index: 20;
		box-sizing: border-box;
		min-width: 200px;
		margin: 0;
		padding: 8px;
		border-radius: 20px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		list-style: none;
	}
	.trips-option {
		display: flex;
		align-items: center;
		justify-content: space-between;
		box-sizing: border-box;
		width: 100%;
		padding: 12px 14px;
		border: 0;
		border-radius: 12px;
		background: none;
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		cursor: pointer;
	}
	.trips-option.on,
	.trips-option:hover {
		background: var(--bg-sunken);
	}
	.trips-option:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	@media (max-width: 720px) {
		.foot {
			padding: 0;
		}
	}
</style>
