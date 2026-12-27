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

export const FAVORITE_PROVIDER = 'hospitable';
export const FAVORITE_SIGN_UP = 'https://hospitable.com';

export const PMS_PROVIDERS: readonly PmsProvider[] = [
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
				'Choose Add new.',
				'Name it Better Guests and leave Read and Write ticked, so guests can open your checkout page.',
				'Select the copy button to copy the token.'
			]
		}
	},
	{
		id: 'hostaway',
		name: 'Hostaway',
		art: '/icons/app-hostaway.png',
		fill: '#ff7f3f'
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
		fill: '#ffffff'
	}
];

export function importable(system: PmsProvider): boolean {
	return system.connection !== undefined || system.signIn === true;
}

export const IMPORTABLE_PROVIDERS: readonly PmsProvider[] = PMS_PROVIDERS.filter(importable);

export function canConnect(system: PmsProvider, signInReady: readonly string[]): boolean {
	return Boolean(system.connection) || (Boolean(system.signIn) && signInReady.includes(system.id));
}
