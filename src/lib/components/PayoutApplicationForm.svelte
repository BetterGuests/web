<script lang="ts">
	import { failureOf } from '#lib/api/api.ts';
	import { savePayoutApplication } from '#lib/api/payments.ts';
	import { Button, Segmented, TextField } from '#lib/brand/index.ts';
	import PayoutOwnerFields from '#lib/components/PayoutOwnerFields.svelte';
	import {
		COMPANY_TYPES,
		JOB_TITLES,
		MAX_OTHER_OWNERS,
		STEPS,
		US_STATES,
		blankOwner,
		missingFor,
		type OnFile,
		type Owner,
		type PayoutForm,
		type Step
	} from '#lib/payouts/application.ts';
	import type { PaymentsState } from '#lib/stays/paymentsCopy.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		form: PayoutForm;
		onFile: OnFile;
		onsaved: (state: PaymentsState) => void;
		oncancel: () => void;
	}

	let { form = $bindable(), onFile, onsaved, oncancel }: Props = $props();

	const TITLES: Record<Step, string> = {
		you: 'About you',
		business: 'How you host',
		bank: 'Where we send payouts',
		bookings: 'Your direct bookings'
	};
	const CONFLICT = 409;
	const UNPROCESSABLE = 422;

	let index = $state(0);
	let saving = $state(false);
	let missing = $state<string[]>([]);
	const step = $derived(STEPS[index] ?? 'you');
	const last = $derived(index === STEPS.length - 1);
	const hostAs = $derived(form.asCompany ? 'company' : 'individual');

	function chooseHostAs(value: string) {
		form.asCompany = value === 'company';
	}

	function failed(error: unknown) {
		const { status, message } = failureOf(error);
		if (status === CONFLICT) {
			showToast('Your details are with Talus for review, so they can’t change right now.');
		} else if (status === UNPROCESSABLE && message) {
			showToast(message);
		} else {
			showToast('We couldn’t save your details. Try again in a minute.');
		}
	}

	async function next(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		missing = missingFor(step, form, onFile);
		if (missing.length > 0) return;
		saving = true;
		try {
			const state = await savePayoutApplication(form);
			if (last) {
				onsaved(state);
				return;
			}
			index += 1;
			window.scrollTo({ top: 0 });
		} catch (error) {
			failed(error);
		} finally {
			saving = false;
		}
	}

	function back() {
		missing = [];
		if (index === 0) {
			oncancel();
			return;
		}
		index -= 1;
	}

	function addOwner() {
		if (form.others.length < MAX_OTHER_OWNERS) form.others.push(blankOwner());
	}
</script>

<form class="payout-form" onsubmit={next} autocomplete="off" novalidate>
	<p class="progress">Step {index + 1} of {STEPS.length}</p>
	<h2>{TITLES[step]}</h2>

	{#if step === 'you'}
		<p class="lead">
			Our payments partner, Talus, checks who gets paid. Use your legal name, as it appears on your
			ID.
		</p>
		<PayoutOwnerFields bind:owner={form.owner} ssnOnFile={onFile.ssn[0]} disabled={saving} />
	{:else if step === 'business'}
		<Segmented
			label="You host as"
			mode="radio"
			value={hostAs}
			onchange={chooseHostAs}
			options={[
				{ value: 'individual', label: 'Myself' },
				{ value: 'company', label: 'A company' }
			]}
		/>
		<div class="grid">
			<TextField
				label="When you started hosting"
				type="date"
				bind:value={form.startedOn}
				clearable={false}
				disabled={saving}
			/>
			<TextField
				label="Name guests see (optional)"
				bind:value={form.tradingName}
				disabled={saving}
			/>
		</div>
		{#if form.asCompany}
			<div class="grid">
				<label class="select">
					<span>Business type</span>
					<select bind:value={form.companyType} disabled={saving}>
						<option value="" disabled>Choose</option>
						{#each COMPANY_TYPES as type (type)}
							<option value={type}>{type}</option>
						{/each}
					</select>
				</label>
				<TextField label="Legal business name" bind:value={form.legalName} disabled={saving} />
				<TextField
					label="EIN"
					type="password"
					inputmode="numeric"
					maxlength={10}
					bind:value={form.ein}
					helper={onFile.tin ? `On file, ending ${onFile.tin}. Leave blank to keep it.` : undefined}
					disabled={saving}
				/>
				<TextField
					label="Business phone (optional)"
					type="tel"
					bind:value={form.businessPhone}
					disabled={saving}
				/>
			</div>
			<label class="check">
				<input type="checkbox" bind:checked={form.sameAddress} disabled={saving} />
				The business address is my home address
			</label>
			{#if !form.sameAddress}
				<div class="grid">
					<div class="wide">
						<TextField
							label="Business street address"
							bind:value={form.businessAddress.address}
							disabled={saving}
						/>
					</div>
					<TextField label="City" bind:value={form.businessAddress.city} disabled={saving} />
					<label class="select">
						<span>State</span>
						<select bind:value={form.businessAddress.state} disabled={saving}>
							<option value="" disabled>Choose</option>
							{#each US_STATES as code (code)}
								<option value={code}>{code}</option>
							{/each}
						</select>
					</label>
					<TextField
						label="ZIP code"
						inputmode="numeric"
						maxlength={5}
						bind:value={form.businessAddress.zip}
						disabled={saving}
					/>
				</div>
			{/if}
			<h3>Your role</h3>
			<div class="grid">
				<label class="select">
					<span>Role</span>
					<select bind:value={form.owner.jobTitle} disabled={saving}>
						<option value="" disabled>Choose</option>
						{#each JOB_TITLES as title (title)}
							<option value={title}>{title}</option>
						{/each}
					</select>
				</label>
				<TextField
					label="Your ownership %"
					inputmode="numeric"
					maxlength={3}
					bind:value={form.owner.ownership}
					disabled={saving}
				/>
			</div>
			<h3>Other owners</h3>
			<p class="lead">Add anyone else who owns 25% or more of the company.</p>
			{#each form.others as _, at (at)}
				<section class="owner">
					<div class="owner-head">
						<h4>Owner {at + 2}</h4>
						<Button
							variant="secondary"
							size="sm"
							disabled={saving}
							onclick={() => form.others.splice(at, 1)}
						>
							Remove
						</Button>
					</div>
					<PayoutOwnerFields
						bind:owner={
							() => form.others[at] ?? blankOwner(), (owner: Owner) => (form.others[at] = owner)
						}
						ssnOnFile={onFile.ssn[at + 1]}
						withRole
						disabled={saving}
					/>
				</section>
			{/each}
			{#if form.others.length < MAX_OTHER_OWNERS}
				<Button variant="secondary" size="sm" disabled={saving} onclick={addOwner}>
					Add an owner
				</Button>
			{/if}
		{/if}
	{:else if step === 'bank'}
		<p class="lead">A US checking account in your name or your company’s name.</p>
		<div class="grid">
			<TextField label="Bank name" bind:value={form.bankName} disabled={saving} />
			<TextField
				label="Name on the account"
				bind:value={form.accountHolder}
				helper="Leave blank to use your legal name."
				disabled={saving}
			/>
			<TextField
				label="Routing number"
				inputmode="numeric"
				maxlength={9}
				bind:value={form.routingNumber}
				helper={onFile.routingNumber
					? `On file, ending ${onFile.routingNumber}. Leave blank to keep it.`
					: undefined}
				disabled={saving}
			/>
			<TextField
				label="Account number"
				type="password"
				inputmode="numeric"
				maxlength={17}
				bind:value={form.accountNumber}
				helper={onFile.accountNumber
					? `On file, ending ${onFile.accountNumber}. Leave blank to keep it.`
					: undefined}
				disabled={saving}
			/>
			<TextField
				label="Account number again"
				type="password"
				inputmode="numeric"
				maxlength={17}
				bind:value={form.accountNumberAgain}
				disabled={saving}
			/>
		</div>
	{:else}
		<p class="lead">Your best guesses are fine. Talus uses these to set your payout limits.</p>
		<div class="grid">
			<div class="wide">
				<TextField
					label="Website where guests find you"
					type="url"
					bind:value={form.website}
					helper="Your listing link or your own site, starting with https://"
					disabled={saving}
				/>
			</div>
			<TextField
				label="Direct bookings per month ($)"
				inputmode="decimal"
				bind:value={form.monthly}
				disabled={saving}
			/>
			<TextField
				label="Typical booking ($)"
				inputmode="decimal"
				bind:value={form.typical}
				disabled={saving}
			/>
			<TextField
				label="Largest booking ($)"
				inputmode="decimal"
				bind:value={form.largest}
				disabled={saving}
			/>
			<TextField
				label="American Express per month ($)"
				inputmode="decimal"
				bind:value={form.amexMonthly}
				helper="Enter 0 if you don’t expect any."
				disabled={saving}
			/>
		</div>
	{/if}

	{#if missing.length > 0}
		<div class="missing" role="alert">
			<p>Check these before you go on:</p>
			<ul>
				{#each missing as item (item)}<li>{item}</li>{/each}
			</ul>
		</div>
	{/if}

	<div class="actions">
		<Button variant="secondary" type="button" disabled={saving} onclick={back}>
			{index === 0 ? 'Cancel' : 'Back'}
		</Button>
		<Button variant="dark" type="submit" loading={saving}>
			{last ? 'Save and review' : 'Save and continue'}
		</Button>
	</div>
	<p class="fine">
		Your details go straight to Talus over an encrypted connection. Better Guests does not keep your
		Social Security, tax ID or bank numbers.
	</p>
</form>

<style>
	.payout-form {
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
	}
	.progress {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	h2 {
		margin: 0;
		font-size: 20px;
		font-weight: 600;
	}
	h3 {
		margin: 8px 0 0;
		font-size: 16px;
		font-weight: 600;
	}
	h4 {
		margin: 0;
		font-size: 15px;
		font-weight: 600;
	}
	.lead,
	.fine {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
	}
	.fine {
		font-size: 13px;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 12px;
	}
	.wide {
		grid-column: 1 / -1;
	}
	.owner {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 16px;
		border: 1px solid var(--bg-hairline);
		border-radius: 12px;
	}
	.owner-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.check {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 15px;
	}
	.select {
		display: flex;
		flex-direction: column;
		gap: 4px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	select {
		box-sizing: border-box;
		width: 100%;
		min-height: 44px;
		padding: 0 12px;
		border: 0;
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
	}
	.missing {
		padding: 12px 16px;
		border-radius: 12px;
		background: var(--bg-sunken);
		font-size: 15px;
	}
	.missing p,
	.missing ul {
		margin: 0;
	}
	.missing ul {
		padding-left: 20px;
	}
	.actions {
		display: flex;
		gap: 12px;
		justify-content: space-between;
	}
</style>
