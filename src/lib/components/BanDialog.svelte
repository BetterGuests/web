<script lang="ts">
	import { banAccount } from '#lib/api/bans.ts';
	import { Button, TextField } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	const MAX_REASON = 500;

	interface Props {
		person: { accountId: string; name: string } | null;
		demo?: boolean;
		onclose: () => void;
		onbanned?: () => void;
	}

	let { person, demo = false, onclose, onbanned }: Props = $props();

	let reason = $state('');
	let busy = $state(false);

	function close() {
		reason = '';
		onclose();
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		const target = person;
		const why = reason.trim();
		if (!target || !why || busy) return;
		busy = true;
		try {
			if (!demo) await banAccount(target.accountId, why);
			showToast(demo ? 'Demo: nobody was banned.' : `${target.name} is banned.`, { tone: 'info' });
			close();
			onbanned?.();
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busy = false;
		}
	}
</script>

<Modal
	bind:open={
		() => person !== null,
		(open) => {
			if (!open) close();
		}
	}
	title="Ban {person?.name ?? 'this account'}?"
	narrow
	small
>
	<form onsubmit={submit}>
		<p>
			They are locked out of Better Guests and their listings stop taking bookings. Payouts to them
			wait. No booking is cancelled until you do it under Bans.
		</p>
		<TextField
			label="Reason (only the team sees this)"
			bind:value={reason}
			maxlength={MAX_REASON}
			required
		/>
		<Button type="submit" variant="danger" fullWidth loading={busy} disabled={!reason.trim()}>
			Ban account
		</Button>
	</form>
</Modal>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
</style>
