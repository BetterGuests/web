import { readField, readString } from '#lib/api/json.ts';

const SCRIPT_URL = 'https://js.verygoodvault.com/vgs-collect/3.2.1/vgs-collect.js';
const LOAD_FAILED = 'The secure card form did not load.';

export interface CollectSession {
	vaultId: string;
	environment: string;
	accessToken: string;
}

interface FieldOptions {
	placeholder?: string;
	css?: Record<string, string>;
}

export interface CollectForm {
	cardholderNameField(selector: string, options: FieldOptions): unknown;
	cardNumberField(selector: string, options: FieldOptions): unknown;
	cardExpirationDateField(selector: string, options: FieldOptions): unknown;
	cardCVCField(selector: string, options: FieldOptions): unknown;
	createCard(
		request: { auth: string; data: { cardholder: Record<string, never> } },
		onSuccess: (status: number, card: unknown) => void,
		onError: (error: unknown) => void
	): void;
}

export interface Collect {
	create(vaultId: string, environment: string, onState: () => void): CollectForm;
}

declare global {
	interface Window {
		VGSCollect?: Collect;
	}
}

export function parseCollectSession(raw: unknown): CollectSession {
	return {
		vaultId: readString(raw, 'vault_id'),
		environment: readString(raw, 'environment'),
		accessToken: readString(raw, 'access_token')
	};
}

export function vaultCardId(status: number, card: unknown): string {
	if (status < 200 || status >= 300) return '';
	return readString(readField(card, 'data'), 'id');
}

export function loadCollect(): Promise<Collect> {
	if (window.VGSCollect) return Promise.resolve(window.VGSCollect);
	return new Promise((resolve, reject) => {
		const script = document.createElement('script');
		const fail = () => {
			script.remove();
			reject(new Error(LOAD_FAILED));
		};
		script.src = SCRIPT_URL;
		script.onload = () => {
			if (window.VGSCollect) resolve(window.VGSCollect);
			else fail();
		};
		script.onerror = fail;
		document.head.append(script);
	});
}

export function createVaultCard(form: CollectForm, accessToken: string): Promise<string> {
	return new Promise((resolve, reject) => {
		const fail = () => {
			reject(new Error('Check your card details and try again.'));
		};
		form.createCard(
			{ auth: accessToken, data: { cardholder: {} } },
			(status, card) => {
				const id = vaultCardId(status, card);
				if (id) resolve(id);
				else fail();
			},
			fail
		);
	});
}
