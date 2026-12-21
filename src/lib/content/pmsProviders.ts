export interface PmsProvider {
	id: string;
	name: string;
	art: string;
	fill: string;
	signIn?: boolean;
	connection?: {
		accountLabel?: string;
		secretLabel: string;
		steps: readonly string[];
		kept?: boolean;
	};
}

export const PMS_PROVIDERS: readonly PmsProvider[] = [
	{
		id: 'hostaway',
		name: 'Hostaway',
		art: '/icons/app-hostaway.png',
		fill: '#ff7f3f',
		connection: {
			accountLabel: 'Account ID',
			secretLabel: 'API key',
			steps: [
				'In Hostaway, open Settings, then Hostaway API.',
				'Choose Create and pick Hostaway Public API as the partner.',
				'Copy the account ID and API key. The key is shown once.'
			]
		}
	},
	{
		id: 'guesty',
		name: 'Guesty',
		art: '/icons/app-guesty.png',
		fill: '#ffffff'
	},
	{
		id: 'lodgify',
		name: 'Lodgify',
		art: '/icons/app-lodgify.png',
		fill: '#ffffff',
		connection: {
			secretLabel: 'API key',
			steps: ['In Lodgify, open Settings, then Public API.', 'Copy your API key.']
		}
	},
	{
		id: 'hospitable',
		name: 'Hospitable',
		art: '/icons/app-hospitable.png',
		fill: '#ffffff',
		connection: {
			secretLabel: 'Personal access token',
			kept: true,
			steps: [
				'In Hospitable, open Settings, then Integrations, then API access.',
				'On the Access tokens tab, choose Add new.',
				'Name it Better Guests, give it Read access and create it.',
				'Copy the token. Hospitable shows it once.'
			]
		}
	},
	{
		id: 'ownerrez',
		name: 'OwnerRez',
		art: '/icons/app-ownerrez.png',
		fill: '#58ad58',
		signIn: true
	}
];

export function importable(system: PmsProvider): boolean {
	return system.connection !== undefined || system.signIn === true;
}

export const IMPORTABLE_PROVIDERS: readonly PmsProvider[] = PMS_PROVIDERS.filter(importable);

export function canConnect(system: PmsProvider, signInReady: readonly string[]): boolean {
	return Boolean(system.connection) || (Boolean(system.signIn) && signInReady.includes(system.id));
}
