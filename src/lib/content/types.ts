import type { GuideId } from '#lib/content/guides.ts';

export type ErrorFamily = 'redirect' | 'client' | 'server';
export type ConsentAnswer = 'accepted' | 'declined';
export type ConsentChoice = ConsentAnswer | null;

export interface ErrorImage {
	readonly image: string;
	readonly alt: string;
}

export interface ErrorCopy {
	readonly title: string;
	readonly message: string;
}

export interface ErrorKind extends ErrorImage, ErrorCopy {
	readonly family: ErrorFamily;
	readonly retry: boolean;
	readonly offline: boolean;
}

export type ProblemAction = 'signIn' | 'retry' | 'none';

export interface Problem extends ErrorKind {
	readonly action: ProblemAction;
}

export interface ConsentState {
	choice: ConsentChoice;
	ready: boolean;
	open: boolean;
}

export interface HowItWorksState {
	isOpen: boolean;
	guide: GuideId;
}

export interface LegalSection {
	readonly heading: string;
	readonly body?: readonly string[];
	readonly list?: readonly string[];
}

export interface LegalPage {
	readonly title: string;
	readonly lead: string;
	readonly legal?: boolean;
	readonly updated?: string;
	readonly sections: readonly LegalSection[];
}

export interface FooterLink {
	readonly href: string;
	readonly label: string;
}
