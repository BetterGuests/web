<script lang="ts">
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk';
	import { claimCelebration } from '#lib/auth/authCelebration.ts';
	import { authOverlay } from '#lib/auth/authOverlay.svelte.ts';
	import { confetti, fireworks } from '#lib/brand/index.ts';

	const FIREWORK_SHELLS = 5;
	const AUTH_PATHS = ['/sign-in', '/sign-up'];

	const ctx = useClerkContext();

	$effect(() => {
		const user = ctx.user;
		if (!user || authOverlay.isOpen) return;
		if (AUTH_PATHS.some((prefix) => page.url.pathname.startsWith(prefix))) return;
		const kind = claimCelebration(user);
		if (kind === 'new') void fireworks({ shells: FIREWORK_SHELLS });
		else if (kind === 'back') void confetti();
	});
</script>
