import { api } from '#lib/api/api.ts';
import { UPDATED } from '#lib/content/legal.ts';

export const BIOMETRIC_CONSENT_TEXT =
	'I consent to Better Guests and its identity provider scanning my government ID and my face to verify me, and to the use and deletion of that data as described in the identity verification notice.';

export const BIOMETRIC_POLICY_VERSION = UPDATED;

export function grantBiometricConsent(): Promise<unknown> {
	return api('/api/v1/compliance/consents', {
		method: 'POST',
		body: { kind: 'biometric', policy_version: BIOMETRIC_POLICY_VERSION }
	});
}
