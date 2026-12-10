<script lang="ts">
	import { Banner, Button, TextField } from '#lib/brand/index.ts';
	import type { ClerkUser } from '#lib/auth/types.ts';
	import { readArray, readString } from '#lib/api/json.ts';

	interface Props {
		user: ClerkUser | null | undefined;
		onsaved: () => void;
	}

	let { user, onsaved }: Props = $props();

	// svelte-ignore state_referenced_locally
	let firstName = $state(user?.firstName ?? '');
	// svelte-ignore state_referenced_locally
	let lastName = $state(user?.lastName ?? '');
	let saving = $state(false);
	let problem = $state('');

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		if (!firstName.trim() || !lastName.trim()) {
			problem = 'Add your first and last name.';
			return;
		}
		saving = true;
		problem = '';
		try {
			await user?.update({ firstName: firstName.trim(), lastName: lastName.trim() });
			onsaved();
		} catch (error) {
			const [first] = readArray(error, 'errors');
			problem =
				readString(first, 'longMessage') ||
				'We couldn’t save your name. Check both fields, then continue.';
		} finally {
			saving = false;
		}
	}
</script>

<form class="form" onsubmit={save} novalidate>
	{#if problem}<Banner tone="error">{problem}</Banner>{/if}
	<TextField label="First name" autocomplete="given-name" required bind:value={firstName} />
	<TextField label="Last name" autocomplete="family-name" required bind:value={lastName} />
	<Button type="submit" fullWidth loading={saving}>Create account</Button>
</form>

<style>
	.form {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
</style>
