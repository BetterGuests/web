import { IMPORTABLE_PROVIDERS, type PmsProvider } from './pmsProviders.ts';

export const AGENT_GUIDE_PATH = '/agents.md';
const IMPORT_PATH = '/onboarding/step-2-import';

const RULES = [
	'Type the credentials only into the Better Guests form. Never paste them into this chat, a file, or any other site.',
	'Better Guests never shows them again, and no one there can read them.',
	'If I need to sign in, enter a code, or pass an ID check, stop and ask me.',
	'Do not publish a listing, add a card, pay, or accept terms for me.',
	'If anything fails, tell me the exact message on screen.'
] as const;

function numbered(lines: readonly string[]): string {
	return lines.map((line, index) => `${index + 1}. ${line}`).join('\n');
}

function bullets(lines: readonly string[]): string {
	return lines.map((line) => `- ${line}`).join('\n');
}

function fields(provider: PmsProvider): string {
	const { connection } = provider;
	if (!connection) return '';
	return [connection.accountLabel, connection.secretLabel].filter(Boolean).join(' and ');
}

function credentialSteps(provider: PmsProvider): string[] {
	const { connection } = provider;
	if (connection) {
		return [
			`Get my ${fields(provider)} from ${provider.name}. ${connection.steps.join(' ')}`,
			`Open the Better Guests connect page, choose ${provider.name}, enter the ${fields(provider)}, and select Find my places.`
		];
	}
	return [
		`Open the Better Guests connect page and choose ${provider.name}.`,
		`Select Continue to ${provider.name}. I will sign in there and approve access. Wait for me.`
	];
}

export function providerPrompt(provider: PmsProvider, origin: string): string {
	return [
		`Help me connect ${provider.name} to Better Guests so I can list my places. Connecting imports my places, so I do not have to type them in.`,
		'',
		'Do this in order:',
		numbered([
			...credentialSteps(provider),
			'Choose the places to import. If a place is missing beds, bathrooms or a property type, ask me or read it from my property system.',
			'Finish the import and check that Continue is enabled.'
		]),
		'',
		`Connect page: ${origin}${IMPORT_PATH}`,
		`Full guide: ${origin}${AGENT_GUIDE_PATH}`,
		'',
		'Rules:',
		bullets(RULES)
	].join('\n');
}

export function genericPrompt(origin: string): string {
	const supported = IMPORTABLE_PROVIDERS.map(({ name }) => name).join(', ');
	return [
		'Help me connect my property system to Better Guests so I can list my places. Connecting imports my places, so I do not have to type them in.',
		'',
		`Supported systems: ${supported}.`,
		'',
		'Do this in order:',
		numbered([
			'Ask me which property system I use.',
			`Read the steps for it in the guide: ${origin}${AGENT_GUIDE_PATH}`,
			`Get my credentials from that system, then open ${origin}${IMPORT_PATH}.`,
			'Choose my system, connect it, and import my places.',
			'Check that Continue is enabled.'
		]),
		'',
		'Rules:',
		bullets(RULES)
	].join('\n');
}

export function agentPrompt(provider: PmsProvider | null, origin: string): string {
	return provider ? providerPrompt(provider, origin) : genericPrompt(origin);
}

function guideSection(provider: PmsProvider, origin: string): string {
	const { connection } = provider;
	if (connection) {
		return [
			`## ${provider.name}`,
			'',
			`Method: API credentials. You need the ${fields(provider)}.`,
			'',
			'Get the credentials:',
			numbered(connection.steps),
			'',
			`Then open ${origin}${IMPORT_PATH}, choose ${provider.name}, enter them, and select Find my places.`
		].join('\n');
	}
	return [
		`## ${provider.name}`,
		'',
		'Method: sign in. There is no key to copy.',
		'',
		numbered([
			`Open ${origin}${IMPORT_PATH} and choose ${provider.name}.`,
			`Select Continue to ${provider.name}. The host signs in and approves access.`,
			'Better Guests returns the host to the import step with their places listed.'
		])
	].join('\n');
}

export function agentGuide(origin: string): string {
	return [
		'# Connect a property system to Better Guests',
		'',
		'Hosts need a connected property system (PMS) to list. Connecting one imports the places of your host. Guests pay on the checkout page of the host’s property system.',
		'',
		'## Before you start',
		'',
		bullets([
			'The host must have a Better Guests account. Sign up at ' +
				`${origin}/onboarding/step-1-join.`,
			'Importing needs an ID check. It lasts a year. If the host sees it, hand control back to them.',
			'Imports are limited to 10 per hour. Do not retry in a loop.'
		]),
		'',
		'## Rules',
		'',
		bullets(RULES),
		'',
		...IMPORTABLE_PROVIDERS.flatMap((provider) => [guideSection(provider, origin), '']),
		'## Check it worked',
		'',
		`Continue is enabled on ${origin}${IMPORT_PATH}. In the app, open Settings, then PMS integrations, to import more places later.`,
		''
	].join('\n');
}
