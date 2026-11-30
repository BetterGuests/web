<script lang="ts">
	import { banAccount } from '#lib/api/bans.ts';
	import { TextField } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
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

	async function ban() {
		const target = person;
		const why = reason.trim();
		if (!target || !why || busy) return;
		busy = true;
		try {
			if (!demo) await banAccount(target.accountId, why);
			showToast(demo ? 'Demo: nobody was banned.' : `${target.name} is banned.`, { tone: 'info' });
			onbanned?.();
			close();
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busy = false;
		}
	}
</script>

<ConfirmDelete
	bind:open={
		() => person !== null,
		(open) => {
			if (!open) close();
		}
	}
	title="Ban {person?.name ?? 'this account'}?"
	message="They are locked out of Better Guests and their listings stop taking bookings. Payouts to them wait. No booking is cancelled until you do it under Bans."
	confirmLabel="Ban account"
	busyLabel="Banning…"
	{busy}
	blocked={!reason.trim()}
	onconfirm={ban}
>
	<TextField label="Reason (only the team sees this)" bind:value={reason} maxlength={MAX_REASON} />
</ConfirmDelete>
