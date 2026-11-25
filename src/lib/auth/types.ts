import type { ClerkContext } from 'svelte-clerk';

export type Clerk = NonNullable<ClerkContext['clerk']>;
export type ClerkUser = NonNullable<ClerkContext['user']>;

export type ContactKind = 'email' | 'phone';
export type Provider = 'google' | 'apple' | 'facebook';
export type FlowKind = 'signIn' | 'signUp';

export interface Verification {
	readonly flow: FlowKind;
	readonly kind: ContactKind;
	readonly identifier: string;
}

export interface UrlLike {
	origin: string;
	searchParams: { get: (name: string) => string | null };
}

export interface CodeError extends Error {
	code: string;
}

export type EmailResource = ClerkUser['emailAddresses'][number];
export type PhoneResource = ClerkUser['phoneNumbers'][number];
export type ContactResource = EmailResource | PhoneResource;

export type AgeGate = 'adult' | 'minor';

export interface DateParts {
	month: string;
	day: string;
	year: string;
}

export type AgeResult = { ok: true; age: number } | { ok: false; reason: 'invalid' };

export interface Country {
	readonly code: string;
	readonly name: string;
	readonly dial: string;
	readonly trunkZero: boolean;
}

export type CountryList = readonly [Country, ...Country[]];

export interface RememberedUser {
	firstName: string;
	avatarUrl: string;
	masked: string;
	kind: ContactKind;
	identifier: string;
}

export interface PrimaryContact {
	kind: ContactKind;
	identifier: string;
}

export interface AttemptStore {
	getItem: (key: string) => string | null;
	setItem: (key: string, value: string) => void;
	removeItem: (key: string) => void;
}

export type Celebration = 'new' | 'back';

export interface CelebrationUser {
	createdAt?: Date | number | null;
}

export type OnboardingStep = 'name' | 'id';

export interface NamedUser {
	firstName?: string | null;
}

export interface OnboardingOptions {
	requireId?: boolean;
}

export interface AuthOptions {
	next?: string | null;
	requireId?: boolean;
}

export interface AuthOverlayState {
	isOpen: boolean;
	next: string | null;
	requireId: boolean;
	session: number;
}

export interface PersonaClient {
	open: () => void;
	destroy: () => void;
}

export interface PersonaResult {
	status: string;
}

export interface PersonaClientOptions {
	environmentId: string;
	inquiryId: string;
	sessionToken: string;
	parent: HTMLElement;
	onReady: () => void;
	onComplete: (result: PersonaResult) => void;
	onCancel: () => void;
	onError: () => void;
}

export interface PersonaSdk {
	Client: new (options: PersonaClientOptions) => PersonaClient;
}

export interface Inquiry {
	inquiryId: string;
	sessionToken: string;
}

export interface StartInquiryOptions {
	replace?: boolean;
}

export type VerificationStatus =
	| 'none'
	| 'created'
	| 'pending'
	| 'needs_review'
	| 'completed'
	| 'failed'
	| 'declined'
	| 'expired'
	| 'stale';

export interface VerificationState {
	status: VerificationStatus;
	verified: boolean;
}

export interface FlowHandlers {
	onComplete: (status: string) => void;
	onCancel: () => void;
	onError: (message: string) => void;
}

export interface IdentityFlowOptions extends FlowHandlers {
	environmentId: string;
	inquiry: Inquiry;
}
