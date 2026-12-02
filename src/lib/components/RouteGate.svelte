<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { beforeNavigate, goto, refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { openAuth } from '#lib/auth/authOverlay.svelte.ts';
	import { forgetReads } from '#lib/api/readCache.ts';
	import { isMembersOnly, signInPromptFor } from '#lib/auth/protectedRoutes.ts';
	import { browserClerk } from '#lib/auth/clerk.ts';
	import { signInStartup } from '#lib/auth/signInStartup.ts';
	import { suspension } from '#lib/auth/suspension.svelte.ts';
	import { CONTACT_SUPPORT } from '#lib/content/contacts.ts';
	import { BrandLoader } from '#lib/brand/index.ts';
	import FormSkeleton from '#lib/components/FormSkeleton.svelte';
	import HubSkeleton from '#lib/components/HubSkeleton.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { hubSkeletonView } from '#lib/stays/hubSkeleton.ts';

	let { children }: { children: Snippet } = $props();

	const ctx = useClerkContext();
	const prompt = $derived(signInPromptFor(page.url.pathname));
	const membersOnly = $derived(isMembersOnly(page.url.pathname));
	const adminArea = $derived(page.url.pathname.startsWith(resolve('/admin/property-proofs')));
	const hostingArea = $derived(
		page.route.id === '/hosting' || page.route.id?.startsWith('/hosting/')
	);
	const userId = $derived(ctx.auth.userId);
	let loadedSignedOut = $state(
		signInStartup.takeAskedTooEarly() && signInPromptFor(page.url.pathname) !== null
	);
	const open = $derived((Boolean(userId) && !loadedSignedOut) || (!prompt && !membersOnly));

	let wasSignedOut = false;
	let wasSignedIn = false;

	async function sendHome(next: string | null, replace: boolean) {
		if (page.url.pathname !== resolve('/')) await goto(resolve('/'), { replace });
		if (next) openAuth({ next });
	}

	beforeNavigate((navigation) => {
		const url = navigation.to?.url;
		if (userId !== null || navigation.willUnload || !url || !isMembersOnly(url.pathname)) return;
		navigation.cancel();
		void sendHome(`${url.pathname}${url.search}${url.hash}`, false);
	});

	$effect(() => {
		if (userId !== null || !membersOnly) return;
		untrack(() => {
			const { pathname, search, hash } = page.url;
			void sendHome(wasSignedIn ? null : `${pathname}${search}${hash}`, true);
		});
	});

	$effect(() => {
		if (!userId || !loadedSignedOut) return;
		void untrack(() => refreshAll()).finally(() => {
			loadedSignedOut = false;
		});
	});

	$effect(() => {
		if (userId === null) {
			if (wasSignedIn) void forgetReads();
			suspension.active = false;
			wasSignedOut = true;
		} else if (userId) {
			wasSignedIn = true;
			if (wasSignedOut) void refreshAll();
			wasSignedOut = false;
		}
	});
</script>

{#if suspension.active}
	<main class="gate">
		<ProfileEmpty
			minHeight="70vh"
			image="/icons/guests.png"
			title="Your account is suspended"
			message="If this is a mistake, email {CONTACT_SUPPORT}."
			actionLabel="Sign out"
			onaction={() => void browserClerk()?.signOut()}
		/>
	</main>
{:else if open}
	{@render children()}
{:else}
	<SiteBar />
	<main class="gate">
		{#if prompt && userId === null}
			<ProfileEmpty
				minHeight="70vh"
				image={prompt.image}
				title={prompt.title}
				message={prompt.message}
				actionLabel="Log in or sign up"
				onaction={() => {
					openAuth();
				}}
			/>
		{:else if adminArea}
			<BrandLoader />
		{:else if hostingArea}
			<HubSkeleton view={hubSkeletonView(page.route.id, page.params)} />
		{:else}
			<FormSkeleton />
		{/if}
	</main>
{/if}

<style>
	:global(body:has(.gate)) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.gate {
		box-sizing: border-box;
		width: 100%;
		padding: 32px var(--bg-page-x) 64px;
	}
</style>
