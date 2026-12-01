<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { COETMap } from '@coet/map';
	import { isRecord, readOptionalString } from '#lib/api/json.ts';
	import { openAuth } from '#lib/auth/authOverlay.svelte.ts';
	import Modal from '#lib/components/Modal.svelte';
	import LiveCardForm from '#lib/components/LiveCardForm.svelte';
	import { page } from '$app/state';
	import StepStage from '#lib/components/StepStage.svelte';
	import {
		Button,
		TextField,
		ListingCard,
		StayRow,
		StayTile,
		Skeleton,
		ListingCardSkeleton,
		RowSkeleton,
		OtpInput,
		SocialButton,
		Avatar,
		Toggle,
		Divider,
		Banner,
		confetti,
		fireworks,
		moneyRain,
		prefersReducedMotion
	} from '#lib/brand/index.ts';

	type Theme = 'system' | 'light' | 'dark';

	const themes: Theme[] = ['system', 'light', 'dark'];
	let theme = $state<Theme>('system');
	$effect(() => {
		const root = document.documentElement;
		if (theme === 'system') delete root.dataset.theme;
		else root.dataset.theme = theme;
	});

	interface Listing {
		id: string;
		title: string;
		meta: string;
		rating?: number;
		reviewCount: number;
		price: string;
		was?: string;
		saving?: string;
		verified?: boolean;
		badge?: string;
		imageUrl?: string;
		images?: string[];
	}

	const HOME_CAMERA = { lat: 33.415, lon: -111.83, zoom: 2.4, bearing: 0, pitch: 0 };
	const MIN_ZOOM = 1.4;
	const MAX_ZOOM = 18;
	const WHEEL_ZOOM_RATE = 1 / 1800;
	const TRACKPAD_ZOOM_RATE = 1 / 450;
	const mapColors = {
		sky: 'var(--bg-sunken)',
		horizon: 'var(--bg-ground)',
		land: 'var(--bg-ground)',
		residential: 'var(--bg-sunken)',
		park: 'var(--bg-sand)',
		water: 'var(--bg-clear)',
		waterLabel: 'var(--bg-ink-3)',
		shade: 'var(--bg-ink-2)',
		paper: 'var(--bg-card)',
		roadMajor: 'var(--bg-card)',
		roadMinor: 'var(--bg-card)',
		casing: 'var(--bg-clear)',
		boundary: 'var(--bg-ink-3)',
		building: 'var(--bg-sand)',
		label: 'var(--bg-ink-2)',
		labelStrong: 'var(--bg-ink)',
		halo: 'var(--bg-ground)'
	};

	let mapEl = $state<HTMLElement>();
	let coetMap = $state<COETMap>();
	type PaletteResolver = (host: HTMLElement, css: Record<string, string>) => Record<string, string>;
	let resolvePalette: PaletteResolver | undefined;
	let reduced = $state(false);

	function toPalette(raw: unknown): Record<string, string> {
		const palette: Record<string, string> = {};
		if (!isRecord(raw)) return palette;
		for (const role of Object.keys(raw)) {
			const color = readOptionalString(raw, role);
			if (color !== undefined) palette[role] = color;
		}
		return palette;
	}

	onMount(() => {
		let cancelled = false;
		reduced = prefersReducedMotion();
		void import('@coet/map').then((lib) => {
			if (cancelled || !mapEl) return;
			resolvePalette = (host, css) => toPalette(lib.resolveCssPalette(host, css));
			const instance = new lib.COETMap(mapEl, {
				camera: HOME_CAMERA,
				palette: resolvePalette(mapEl, mapColors),
				zoomRange: [MIN_ZOOM, MAX_ZOOM]
			});
			instance.map.scrollZoom.setWheelZoomRate(WHEEL_ZOOM_RATE);
			instance.map.scrollZoom.setZoomRate(TRACKPAD_ZOOM_RATE);
			coetMap = instance;
		});
		return () => {
			cancelled = true;
			coetMap?.destroy();
		};
	});

	function repaintMap(_theme: Theme) {
		if (!coetMap || !mapEl || !resolvePalette) return;
		const host = mapEl;
		const apply = resolvePalette;
		const map = coetMap;
		void tick().then(() => {
			map.setPalette(apply(host, mapColors));
		});
	}

	$effect(() => {
		repaintMap(theme);
	});

	function recenter() {
		coetMap?.fly(HOME_CAMERA, { duration: 1.2, altitudeStyle: 'overviewFirst' });
	}

	const colors = [
		['ground', 'Ivory', 'Ground'],
		['card', 'Paper', 'Cards, sheets'],
		['sunken', 'Linen', 'Sunken, inputs'],
		['ink', 'Espresso', 'Ink, primary action'],
		['ink-2', 'Ink 2', 'Body secondary'],
		['ink-3', 'Ink 3', 'Captions'],
		['sand', 'Sand', 'Accent fill, counts'],
		['sand-ink', 'Sand ink', 'Text on sand'],
		['accent', 'Orange 600', 'Large italics, marks, fills'],
		['verified', 'Green 500', 'Savings and success only'],
		['error', 'Rust', 'Errors, declines']
	];

	const variants: ('primary' | 'approve' | 'secondary' | 'accent' | 'ghost' | 'link')[] = [
		'primary',
		'approve',
		'secondary',
		'accent',
		'ghost',
		'link'
	];
	const sizes: ('lg' | 'md' | 'sm')[] = ['lg', 'md', 'sm'];

	let booking = $state(false);
	function fakeBook() {
		booking = true;
		setTimeout(() => {
			booking = false;
		}, 1600);
	}

	let email = $state('');
	let emailTouched = $state(false);
	const emailError = $derived(
		emailTouched && email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
			? 'Enter an email like name@example.com'
			: undefined
	);
	let password = $state('');
	let promo = $state('SUMMER20');
	let city = $state('Sedona');

	let otp = $state('');
	let otpError = $state('');
	let otpDone = $state('');
	function checkOtp(code: string) {
		otpDone = '';
		otpError = code === '123456' ? '' : 'That code is not right. Try again.';
		if (code === '123456') otpDone = 'Code accepted.';
	}
	let contactEmail = $state('');
	let notify = $state(true);
	let marketing = $state(false);

	let saved = $state<Record<string, boolean>>({ emerald: true });
	const listings: Listing[] = [
		{
			id: 'emerald',
			title: 'Emerald Escape',
			meta: 'West Sedona · 3 beds',
			rating: 5.0,
			reviewCount: 128,
			price: '$386',
			was: '$465',
			saving: '17% off',
			verified: true,
			images: ['/photos/hero.jpg', '/photos/host-view.jpg', '/photos/hero.jpg']
		},
		{
			id: 'pool',
			title: 'Splash Mountain Pool Cabin',
			meta: 'Sevierville · 3 beds',
			rating: 4.9,
			reviewCount: 41,
			price: '$493',
			verified: true
		},
		{
			id: 'loft',
			title: 'Quiet loft near the old town',
			meta: 'Porto · 1 bed',
			reviewCount: 0,
			price: '$112',
			badge: 'Guest favourite'
		},
		{
			id: 'broken',
			title: 'Studio with a broken photo',
			meta: 'Austin · Studio',
			rating: 4.8,
			reviewCount: 9,
			price: '$140',
			imageUrl: '/does-not-exist.jpg'
		}
	];

	let confirmEl = $state<HTMLElement>();
	let tasks = $state([
		{ id: 'strip_beds', label: 'Strip the beds', amount: 69.75, done: false },
		{ id: 'take_out_trash', label: 'Take out the trash', amount: 69.75, done: false },
		{ id: 'run_dishwasher', label: 'Run the dishwasher', amount: 34.88, done: false }
	]);
	const fmt = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
	const earned = $derived(tasks.filter((t) => t.done).reduce((sum, t) => sum + t.amount, 0));
	const total = $derived(tasks.reduce((sum, t) => sum + t.amount, 0));
	const allDone = $derived(tasks.every((t) => t.done));
	const demoSteps = ['welcome', 'choose', 'code'];
	let demoStep = $state('choose');
	let demoModal = $state(false);
	let demoInvalid = $state(false);
	let demoCode = $state('');
	const demoIndex = $derived(demoSteps.indexOf(demoStep));

	function toggleTask(index: number) {
		const task = tasks[index];
		if (!task) return;
		const wasAllDone = allDone;
		task.done = !task.done;
		if (!wasAllDone && tasks.every((t) => t.done)) void moneyRain();
	}
</script>

<svelte:head>
	<title>Design system · BetterGuests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="page">
	<header class="top">
		<div class="brand">
			<svg
				width="22"
				height="22"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.3"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
				><path
					d="M12 2.5l2.4 1.7 2.9-.2.9 2.8 2.4 1.7-.9 2.8.9 2.8-2.4 1.7-.9 2.8-2.9-.2L12 21.5l-2.4-1.7-2.9.2-.9-2.8-2.4-1.7.9-2.8-.9-2.8 2.4-1.7.9-2.8 2.9.2z"
				/><path d="M8.6 12.2l2.3 2.3 4.6-4.7" /></svg
			>
			<span class="serif brand-name">Better Guests</span>
		</div>
		<div class="segmented" role="group" aria-label="Theme">
			{#each themes as option (option)}
				<button type="button" aria-pressed={theme === option} onclick={() => (theme = option)}>
					{option.charAt(0).toUpperCase() + option.slice(1)}
				</button>
			{/each}
		</div>
	</header>

	<section class="hero">
		<h1 class="serif">Components, quietly made.</h1>
		<p class="lede">
			The shared web components, built from the Better Guests design system. Tokens, buttons,
			fields, listing cards and the few moments that get a celebration.
		</p>
	</section>

	<nav class="toc" aria-label="Sections">
		<a href="#color">Color</a>
		<a href="#button">Button</a>
		<a href="#field">Field</a>
		<a href="#listing-card">Listing card</a>
		<a href="#stay-row">Stay row</a>
		<a href="#skeleton">Skeleton</a>
		<a href="#sign-in">Sign in</a>
		<a href="#profile">Profile</a>
		<a href="#celebrations">Celebrations</a>
	</nav>

	<section id="color" aria-labelledby="color-h">
		<div class="section-head">
			<h2 id="color-h" class="serif">Color</h2>
			<p class="meta">
				Warm paper, espresso ink, two accents. Orange speaks; blue marks verified IDs and alerts,
				green means savings.
			</p>
		</div>
		<ul class="swatches">
			{#each colors as [token, name, use] (token)}
				<li>
					<span class="swatch" style:background="var(--bg-{token})"></span>
					<span class="serif swatch-name">{name}</span>
					<span class="meta">{use}</span>
				</li>
			{/each}
		</ul>
	</section>

	<section id="button" aria-labelledby="button-h">
		<div class="section-head">
			<h2 id="button-h" class="serif">Button</h2>
			<p class="meta">
				Every control is a pill. On hover, leather buttons darken and their labels shine. Nothing
				bounces.
			</p>
		</div>
		<div class="card">
			<div class="matrix" role="table" aria-label="Button variants by size">
				<div role="row" class="matrix-row head">
					<span role="columnheader"></span>
					{#each sizes as size (size)}<span role="columnheader" class="label">{size}</span>{/each}
				</div>
				{#each variants as variant (variant)}
					<div role="row" class="matrix-row">
						<span role="rowheader" class="label"
							>{variant.charAt(0).toUpperCase() + variant.slice(1)}</span
						>
						{#each sizes as size (size)}
							<span role="cell"
								><Button {variant} {size}
									>{variant === 'approve' ? 'Approve' : 'Request to book'}</Button
								></span
							>
						{/each}
					</div>
				{/each}
			</div>

			<div class="row">
				<Button loading={booking} onclick={fakeBook}>{booking ? 'Booking…' : 'Try loading'}</Button>
				<Button disabled>Unavailable</Button>
				<Button variant="secondary">
					{#snippet leading()}
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linejoin="round"
							><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg
						>
					{/snippet}
					Save
				</Button>
				<Button href="#listing-card" variant="link">
					Browse stays
					{#snippet trailing()}
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg
						>
					{/snippet}
				</Button>
			</div>
			<div class="narrow"><Button fullWidth>Continue</Button></div>
		</div>
	</section>

	<section id="field" aria-labelledby="field-h">
		<div class="section-head">
			<h2 id="field-h" class="serif">Field</h2>
			<p class="meta">
				Label inside, clear button inside. The email checks itself when you leave it.
			</p>
		</div>
		<div class="card fields">
			<TextField
				label="Email"
				type="email"
				autocomplete="email"
				required
				helper="We send your booking confirmation here."
				error={emailError}
				bind:value={email}
				onblur={() => (emailTouched = true)}
			/>
			<TextField
				label="Password"
				type="password"
				autocomplete="new-password"
				helper="At least 8 characters."
				bind:value={password}
			/>
			<TextField label="Promo code" error="That code expired on Oct 31." bind:value={promo} />
			<TextField label="City" disabled bind:value={city} />
		</div>
	</section>

	<section id="listing-card" aria-labelledby="lc-h">
		<div class="section-head">
			<h2 id="lc-h" class="serif">Listing card</h2>
			<p class="meta">
				Photography is the hero. Glass only over photos. Photos scale to 1.03 on hover. Try the
				hearts.
			</p>
		</div>
		<div class="cards">
			{#each listings as l (l.id)}
				<ListingCard
					href="#listing-card"
					title={l.title}
					imageUrl={l.imageUrl}
					images={l.images}
					meta={l.meta}
					rating={l.rating}
					reviewCount={l.reviewCount}
					isNew={l.reviewCount === 0}
					price={l.price}
					was={l.was}
					saving={l.saving}
					verified={l.verified}
					badge={l.badge}
					favorite={!!saved[l.id]}
					onfavoritetoggle={(celebrate: () => void) => {
						saved[l.id] = !saved[l.id];
						if (saved[l.id]) celebrate();
					}}
				/>
			{/each}
		</div>
	</section>

	<section id="stay-row" aria-labelledby="sr-h">
		<div class="section-head">
			<h2 id="sr-h" class="serif">Stay row</h2>
			<p class="meta">
				A small heading with one arrow link on the right, then a row that scrolls sideways. The page
				never does.
			</p>
		</div>
		<div class="stay-rows">
			<StayRow title="Stays in San Diego" href="#stay-row" label="See all stays in San Diego">
				<ul class="bg-stay-list">
					{#each listings as l (l.id)}
						<li class="bg-stay-item">
							<StayTile
								href="#stay-row"
								title={l.title}
								meta={l.meta.split(' · ')[1]}
								price="{l.price} for 3 nights"
								was={l.was}
								saving={l.saving ? `Get up to ${l.saving}` : undefined}
								rating={l.rating}
								reviewCount={l.reviewCount}
								isNew={l.reviewCount === 0}
								favorite={!!saved[l.id]}
								onfavoritetoggle={(celebrate: () => void) => {
									saved[l.id] = !saved[l.id];
									if (saved[l.id]) celebrate();
								}}
							/>
						</li>
					{/each}
				</ul>
			</StayRow>
		</div>
	</section>

	<section id="skeleton" aria-labelledby="sk-h">
		<div class="section-head">
			<h2 id="sk-h" class="serif">Skeleton</h2>
			<p class="meta">
				Placeholders take the exact size of what replaces them, so nothing jumps. The shimmer is a
				slow background sweep and turns into a still fill for reduced motion.
			</p>
		</div>
		<div class="stay-rows">
			<div class="skeleton-primitives">
				<Skeleton width="168px" height="22px" radius="8px" />
				<Skeleton width="36px" height="36px" radius="999px" />
				<Skeleton width="120px" height="12px" radius="6px" />
			</div>
			<div class="skeleton-card"><ListingCardSkeleton /></div>
			<RowSkeleton />
		</div>
	</section>

	<section id="sign-in" aria-labelledby="sign-in-h">
		<div class="section-head">
			<h2 id="sign-in-h" class="serif">Sign in</h2>
			<p class="meta">
				Passwordless parts: social buttons, a divider, an email field, a six digit code and inline
				banners. The code that works here is 123456.
			</p>
		</div>
		<div class="card stack">
			<Button
				variant="secondary"
				onclick={() => {
					openAuth();
				}}>Open the log in overlay</Button
			>
			<SocialButton provider="google" />
			<SocialButton provider="apple" />
			<Divider label="or" />
			<TextField
				label="Email"
				type="email"
				inputmode="email"
				autocomplete="email"
				bind:value={contactEmail}
			/>
			<Divider />
			<OtpInput label="Verification code" bind:value={otp} error={otpError} onComplete={checkOtp} />
			{#if otpDone}<Banner tone="success">{otpDone}</Banner>{/if}
			<Banner tone="info" title="Check your messages"
				>We sent a code. It expires in 10 minutes.</Banner
			>
			<Banner tone="error" title="Too many tries">Wait a minute, then ask for a new code.</Banner>
		</div>
	</section>

	<section id="profile" aria-labelledby="profile-h">
		<div class="section-head">
			<h2 id="profile-h" class="serif">Profile</h2>
			<p class="meta">Avatars fall back to an initial. Toggles are real switches.</p>
		</div>
		<div class="card">
			<div class="row avatars">
				<Avatar name="Maya" size="sm" />
				<Avatar name="Maya" />
				<Avatar name="Maya" size="lg" />
				<Avatar name="Maya" size="lg" src="/none.jpg" />
			</div>
			<Toggle
				label="Trip reminders"
				sub="A nudge the day before checkout."
				divider={false}
				bind:checked={notify}
			/>
			<Toggle label="Offers and news" bind:checked={marketing} />
			<Toggle label="Unavailable" disabled />
		</div>
	</section>

	<section id="map" aria-labelledby="map-h">
		<div class="section-head">
			<h2 id="map-h" class="serif">Map</h2>
			<p class="meta">
				The shared COET map in the Better Guests palette. It zooms out no further than the whole
				globe, and the pill recenters it.
			</p>
		</div>
		<div class="card map-card">
			<div bind:this={mapEl} class="map" role="application" aria-label="Interactive map"></div>
			<div class="map-controls">
				<Button variant="secondary" size="sm" onclick={recenter}>Recenter</Button>
			</div>
		</div>
	</section>

	<section id="payment-card" aria-labelledby="pay-h">
		<div class="section-head">
			<h2 id="pay-h" class="serif">Payment card</h2>
			<p class="meta">
				The card follows Stripe's own fields as you type: brand, the part you are editing, your
				name, and it flips for the CVC. Card details never leave Stripe.
			</p>
		</div>
		<div class="card demo">
			<LiveCardForm
				publishableKey={page.data.stripePublishableKey as string | undefined}
				total="$642.00"
			/>
		</div>
	</section>

	<section id="celebrations" aria-labelledby="cel-h">
		<div class="section-head">
			<h2 id="cel-h" class="serif">Celebrations</h2>
			<p class="meta">
				Only right after something the guest did, never on page load. Off when the device asks for
				reduced motion.
			</p>
		</div>
		{#if reduced}
			<p class="note">Your device asks for reduced motion, so these effects are switched off.</p>
		{/if}

		<div class="celebrations">
			<div class="card demo">
				<h3 class="serif">Booking confirmed</h3>
				<p class="meta">Confetti from the button that confirmed it.</p>
				<div bind:this={confirmEl} class="fit">
					<Button variant="accent" onclick={() => confetti({ origin: confirmEl })}
						>Pay $1,480</Button
					>
				</div>
			</div>

			<div class="card demo">
				<h3 class="serif">Clean-up cash back</h3>
				<p class="meta">Money floats down once every task is approved.</p>
				<ul class="tasks">
					{#each tasks as task, i (task.id)}
						<li>
							<label class:done={task.done}>
								<input
									type="checkbox"
									checked={task.done}
									onchange={() => {
										toggleTask(i);
									}}
								/>
								<span class="task-label">{task.label}</span>
								<span class="task-amount">{fmt(task.amount)}</span>
							</label>
						</li>
					{/each}
				</ul>
				<p class="earned" aria-live="polite">
					{#if allDone}
						<span class="serif earned-figure">{fmt(earned)} back.</span>
					{:else}
						<span class="meta">{fmt(earned)} of {fmt(total)} approved</span>
					{/if}
				</p>
			</div>

			<div class="card demo">
				<h3 class="serif">Biggest moments</h3>
				<p class="meta">Fireworks, kept rare: a first stay, a year as a member.</p>
				<Button variant="secondary" onclick={() => fireworks()}>Fireworks</Button>
			</div>
		</div>
	</section>

	<section id="motion" aria-labelledby="motion-h">
		<div class="section-head">
			<h2 id="motion-h" class="serif">Motion</h2>
			<p class="meta">Step changes, sheets and the wrong-code shake, for checking by hand.</p>
		</div>
		<div class="celebrations">
			<div class="card demo">
				<h3 class="serif">Step change</h3>
				<StepStage step={demoStep} order={demoSteps}>
					{#snippet children(current)}
						<p class="meta" data-demo-step={current}>
							Step: {current}. Forward slides left, back slides right.
						</p>
						{#if current === 'code'}
							<p class="meta">A taller step eases the card height instead of jumping.</p>
							<p class="meta">One more line of copy.</p>
						{/if}
					{/snippet}
				</StepStage>
				<div class="row">
					<Button
						variant="secondary"
						size="sm"
						disabled={demoIndex === 0}
						onclick={() => {
							demoStep = demoSteps[demoIndex - 1] ?? demoStep;
						}}>Back</Button
					>
					<Button
						size="sm"
						disabled={demoIndex === demoSteps.length - 1}
						onclick={() => {
							demoStep = demoSteps[demoIndex + 1] ?? demoStep;
						}}>Next</Button
					>
				</div>
			</div>

			<div class="card demo">
				<h3 class="serif">Wrong code</h3>
				<OtpInput
					label="Demo code"
					invalid={demoInvalid}
					bind:value={demoCode}
					onchange={() => (demoInvalid = false)}
				/>
				<Button variant="secondary" size="sm" onclick={() => (demoInvalid = true)}
					>Trigger error</Button
				>
			</div>

			<div class="card demo">
				<h3 class="serif">Dialog and sheet</h3>
				<Button variant="secondary" onclick={() => (demoModal = true)}>Open dialog</Button>
			</div>
		</div>
	</section>
</div>

<Modal narrow title="Demo dialog" bind:open={demoModal}>
	<p class="meta">Desktop fades and rises. Phones get a bottom sheet.</p>
</Modal>

<style>
	:global(html) {
		color-scheme: light dark;
	}
	:global(html[data-theme='light']) {
		color-scheme: light;
	}
	:global(html[data-theme='dark']) {
		color-scheme: dark;
	}
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}

	.serif {
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
	}
	.page {
		max-width: 1200px;
		margin: 0 auto;
		padding: 32px 20px 120px;
	}

	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.brand-name {
		font-size: 26px;
	}
	.segmented {
		display: flex;
		gap: 4px;
		padding: 4px;
		border-radius: var(--bg-radius-pill);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
	}
	.segmented button {
		height: 36px;
		padding: 0 16px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink-2);
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		cursor: pointer;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.segmented button[aria-pressed='true'] {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.segmented button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	.hero {
		padding: 64px 0 40px;
	}
	h1 {
		max-width: 12ch;
		margin: 0;
		font-size: clamp(56px, 9vw, 104px);
		line-height: 0.95;
	}
	.lede {
		max-width: 46ch;
		margin: 24px 0 0;
		color: var(--bg-ink-2);
		font-size: 17px;
		font-weight: 300;
		line-height: 1.55;
	}

	.toc {
		position: sticky;
		top: 0;
		z-index: 2;
		display: flex;
		gap: 4px;
		margin: 0 -20px;
		padding: 10px 20px;
		overflow-x: auto;
		background: color-mix(in srgb, var(--bg-ground) 88%, transparent);
		backdrop-filter: blur(12px);
		box-shadow: 0 1px 0 var(--bg-hairline);
	}
	.toc a {
		flex-shrink: 0;
		padding: 8px 12px;
		border-radius: var(--bg-radius-pill);
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 500;
		text-decoration: none;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.toc a:hover {
		background: var(--bg-sunken);
		color: var(--bg-ink);
	}

	section[id] {
		padding-top: 64px;
		scroll-margin-top: 56px;
	}
	.section-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px 40px;
		margin-bottom: 24px;
	}
	h2 {
		margin: 0;
		font-size: 56px;
		line-height: 1;
	}
	h3 {
		margin: 0;
		font-size: 28px;
		line-height: 1.15;
	}
	.meta {
		max-width: 52ch;
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.45;
	}
	.label {
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 500;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.card {
		padding: 24px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}

	.swatches {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
		gap: 24px 20px;
	}
	.swatches li {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.swatch {
		height: 88px;
		border-radius: 20px;
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
	}
	.swatch-name {
		font-size: 22px;
		letter-spacing: -0.02em;
	}

	.matrix {
		display: grid;
		gap: 16px;
		overflow-x: auto;
		padding-bottom: 4px;
	}
	.matrix-row {
		display: grid;
		grid-template-columns: 100px repeat(3, minmax(180px, 1fr));
		align-items: center;
		gap: 16px;
		min-width: 680px;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		margin-top: 40px;
		padding-top: 24px;
		box-shadow: 0 -1px 0 var(--bg-hairline);
	}
	.narrow {
		max-width: 342px;
		margin-top: 16px;
	}

	.stack {
		display: flex;
		flex-direction: column;
		gap: 20px;
		max-width: 420px;
	}
	.avatars {
		margin-top: 0;
		padding-top: 0;
		box-shadow: none;
	}

	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
		gap: 24px 20px;
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
		gap: 40px 20px;
	}

	.stay-rows {
		display: flex;
		flex-direction: column;
		gap: 32px;
	}
	.skeleton-primitives {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 20px;
	}
	.skeleton-card {
		width: min(100%, 300px);
	}

	.map-card {
		position: relative;
		padding: 0;
		overflow: hidden;
	}
	.map {
		height: min(640px, 70vh);
		min-height: 360px;
	}
	.map-controls {
		position: absolute;
		top: 16px;
		right: 16px;
		z-index: 1;
	}

	.note {
		margin: 0 0 24px;
		padding: 16px;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-size: 13px;
		font-weight: 500;
	}
	.celebrations {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
		gap: 20px;
	}
	.demo {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
	}
	.fit {
		display: inline-flex;
		margin-top: 8px;
	}
	.tasks {
		align-self: stretch;
	}
	.tasks label {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 56px;
		box-shadow: 0 -1px 0 var(--bg-hairline);
		cursor: pointer;
	}
	.tasks input {
		width: 20px;
		height: 20px;
		margin: 0;
		accent-color: var(--bg-primary);
	}
	.task-label {
		flex: 1;
		font-size: 15px;
		font-weight: 500;
	}
	.done .task-label {
		color: var(--bg-ink-3);
	}
	.task-amount {
		color: var(--bg-ink-3);
		font-size: 15px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}
	.done .task-amount {
		color: var(--bg-verified-ink);
	}
	.earned {
		margin: 4px 0 0;
	}
	.earned-figure {
		font-size: 40px;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
</style>
