<script lang="ts">
	import { useClerkContext } from 'svelte-clerk/client';
	import { clerkMessage } from '#lib/auth/errors.ts';
	import PhotoCropper from '#lib/components/PhotoCropper.svelte';

	interface Props {
		open: boolean;
	}

	const FAILURE = 'We couldn’t update your photo. Check your connection, then choose it again.';

	let { open = $bindable(false) }: Props = $props();

	const ctx = useClerkContext();

	async function savePhoto(image: Blob) {
		const user = ctx.user;
		if (!user) throw new Error(FAILURE);
		try {
			await user.setProfileImage({
				file: new File([image], 'profile.jpg', { type: image.type })
			});
		} catch (failure) {
			throw new Error(clerkMessage(failure, FAILURE), { cause: failure });
		}
	}
</script>

<PhotoCropper
	bind:open
	title="Change your photo"
	saveLabel="Save photo"
	saveFailure={FAILURE}
	aspect={1}
	outputWidth={800}
	maxMegabytes={10}
	round
	onsave={savePhoto}
/>
