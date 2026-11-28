import { api } from '#lib/api/api.ts';
import { readBoolean, readNumber, readString } from '#lib/api/json.ts';
import { createFlowLayer, identityFlow, readyDeadline } from '#lib/auth/flowLayer.ts';
import type {
	IdentityFlowOptions,
	Inquiry,
	PersonaClient,
	PersonaSdk,
	StartInquiryOptions,
	VerificationState,
	VerificationStatus
} from '#lib/auth/types.ts';

const PERSONA_SDK_URL = 'https://cdn.withpersona.com/dist/persona-v5.10.0.js';
const START_PATH = '/api/v1/verification/inquiries';
const STATUS_PATH = '/api/v1/verification/status';
const DELETE_DATA_PATH = '/api/v1/verification/data';
const SDK_LOAD_FAILURE = 'We could not load the ID check. Check your connection and try again.';
const FLOW_FAILURE = 'The ID check had a problem. Try again.';
const SDK_LOAD_TIMEOUT_MS = 20000;
const FLOW_READY_TIMEOUT_MS = 20000;

let sdkPromise: Promise<PersonaSdk> | null = null;

export function loadPersonaSdk(): Promise<PersonaSdk> {
	const existing = window.Persona;
	if (existing) return Promise.resolve(existing);
	sdkPromise ??= new Promise<PersonaSdk>((resolve, reject) => {
		const script = document.createElement('script');
		let settled = false;
		const settle = () => {
			if (settled) return false;
			settled = true;
			clearTimeout(timeout);
			return true;
		};
		const fail = () => {
			if (!settle()) return;
			sdkPromise = null;
			script.remove();
			reject(new Error(SDK_LOAD_FAILURE));
		};
		const timeout = setTimeout(fail, SDK_LOAD_TIMEOUT_MS);
		script.src = PERSONA_SDK_URL;
		script.crossOrigin = 'anonymous';
		script.onload = () => {
			const loaded = window.Persona;
			if (!loaded) {
				fail();
				return;
			}
			if (settle()) resolve(loaded);
		};
		script.onerror = fail;
		document.head.append(script);
	});
	return sdkPromise;
}

function startUrl(replace: boolean, handoff: boolean): string {
	const params = new URLSearchParams();
	if (replace) params.set('replace', 'true');
	if (handoff) params.set('handoff', 'true');
	const query = params.toString();
	return query ? `${START_PATH}?${query}` : START_PATH;
}

export interface IdDataDeletion {
	deleted: number;
	waiting: number;
	retrying: number;
}

export async function deleteIdData(): Promise<IdDataDeletion> {
	const raw = await api(DELETE_DATA_PATH, { method: 'DELETE' });
	return {
		deleted: readNumber(raw, 'deleted'),
		waiting: readNumber(raw, 'waiting'),
		retrying: readNumber(raw, 'retrying')
	};
}

export interface Handoff {
	readonly inquiryId: string;
	readonly oneTimeLink: string;
}

export async function startHandoff({
	replace = false
}: StartInquiryOptions = {}): Promise<Handoff> {
	const raw = await api(startUrl(replace, true), { method: 'POST' });
	return {
		inquiryId: readString(raw, 'inquiry_id'),
		oneTimeLink: readString(raw, 'one_time_link')
	};
}

export async function startInquiry({
	replace = false
}: StartInquiryOptions = {}): Promise<Inquiry> {
	const raw = await api(startUrl(replace, false), { method: 'POST' });
	return {
		inquiryId: readString(raw, 'inquiry_id'),
		sessionToken: readString(raw, 'session_token')
	};
}

const VERIFICATION_STATUSES: readonly VerificationStatus[] = [
	'none',
	'created',
	'pending',
	'needs_review',
	'completed',
	'failed',
	'declined',
	'expired',
	'stale'
];

function isVerificationStatus(value: string): value is VerificationStatus {
	return (VERIFICATION_STATUSES as readonly string[]).includes(value);
}

export async function getVerificationStatus(inquiryId?: string): Promise<VerificationState> {
	const raw = await api(
		inquiryId ? `${STATUS_PATH}?${new URLSearchParams({ inquiry_id: inquiryId })}` : STATUS_PATH
	);
	const status = readString(raw, 'status', 'none');
	return {
		status: isVerificationStatus(status) ? status : 'none',
		verified: readBoolean(raw, 'verified')
	};
}

export async function openIdentityFlow({
	environmentId,
	inquiry,
	onComplete,
	onCancel,
	onError
}: IdentityFlowOptions): Promise<PersonaClient> {
	const Persona = await loadPersonaSdk();
	const layer = createFlowLayer(document);
	const widget: PersonaClient = new Persona.Client({
		environmentId,
		inquiryId: inquiry.inquiryId,
		sessionToken: inquiry.sessionToken,
		parent: layer.element,
		onReady: () => {
			if (deadline.arrived()) flow.open();
		},
		onComplete: (result) => {
			flow.destroy();
			onComplete(result.status);
		},
		onCancel: () => {
			deadline.arrived();
			layer.hide();
			onCancel();
		},
		onError: () => {
			deadline.arrived();
			layer.hide();
			onError(FLOW_FAILURE);
		}
	});
	const flow = identityFlow(widget, layer);
	const deadline = readyDeadline(FLOW_READY_TIMEOUT_MS, () => {
		flow.destroy();
		onError(SDK_LOAD_FAILURE);
	});
	return {
		open: flow.open,
		destroy() {
			deadline.arrived();
			flow.destroy();
		}
	};
}
