<script>
	import { Banner, Button, TextField } from '#lib/brand/index.js';

	/** @type {{ user: any, onsaved: () => void }} */
	let { user, onsaved } = $props();

	// svelte-ignore state_referenced_locally
	let firstName = $state(user?.firstName ?? '');
	// svelte-ignore state_referenced_locally
	let lastName = $state(user?.lastName ?? '');
	let saving = $state(false);
	let problem = $state('');

	/** @param {SubmitEvent} event */
	async function save(event) {
		event.preventDefault();
		if (saving) return;
		if (!firstName.trim()) {
			problem = 'Add your first name so hosts know who is coming.';
			return;
		}
		saving = true;
		problem = '';
		try {
			await user.update({ firstName: firstName.trim(), lastName: lastName.trim() });
			onsaved();
		} catch (error) {
			const first = /** @type {{ errors?: { longMessage?: string }[] }} */ (error)?.errors?.[0];
			problem = first?.longMessage || 'We could not save your name. Try again.';
		} finally {
			saving = false;
		}
	}
</script>

<form class="form" onsubmit={save} novalidate>
	<p class="lead">Your name shows on your booking request.</p>
	{#if problem}<Banner tone="error">{problem}</Banner>{/if}
	<TextField label="First name" autocomplete="given-name" required bind:value={firstName} />
	<TextField label="Last name" autocomplete="family-name" bind:value={lastName} />
	<Button type="submit" fullWidth loading={saving}>Continue</Button>
</form>

<style>
	.form {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.lead {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
</style>
