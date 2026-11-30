export type DocumentType = 'drivers_license' | 'state_id' | 'passport';
export type Side = 'front' | 'back' | 'passport';
export type SessionState =
	| 'not_started'
	| 'awaiting_document'
	| 'document_received'
	| 'processing'
	| 'manual_review'
	| 'verified'
	| 'rejected'
	| 'expired'
	| 'cancelled'
	| 'revoked';

/** A session as the server reports it. It never contains document details. */
export interface IdSession {
	readonly id: string;
	readonly state: SessionState;
	readonly documentType: DocumentType | null;
	readonly expiresAt: string;
	readonly assurance: string;
	readonly reviewReasons: readonly string[];
	readonly decisionReason: string;
	readonly sidesUploaded: readonly Side[];
	readonly phoneConnected: boolean;
	readonly documentsDeleted: boolean;
	readonly issuingCountry: string;
	readonly issuingRegion: string;
	readonly documentExpiresMonth: string;
}

export interface Started {
	readonly session: IdSession;
	readonly handoffToken: string;
	readonly handoffExpiresAt: string;
}

export interface PhotoQuality {
	readonly problems: readonly string[];
}

export interface ReviewDocument {
	readonly id: string;
	readonly side: Side;
	readonly width: number;
	readonly height: number;
	readonly problems: readonly string[];
	readonly deleted: boolean;
}

export interface ReviewItem {
	readonly session: IdSession;
	readonly documents: readonly ReviewDocument[];
}
