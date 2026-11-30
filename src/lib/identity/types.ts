export type DocumentType = 'drivers_license' | 'state_id' | 'passport';
export type Side = 'front' | 'back' | 'passport' | 'selfie';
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
	readonly selfieRequired: boolean;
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
	readonly faceMatch: FaceMatch | null;
}

export type FaceMatchStatus =
	'compared' | 'no_face_on_document' | 'no_face_in_selfie' | 'unavailable' | 'not_offered_region';

export interface FaceMatch {
	readonly status: FaceMatchStatus;
	readonly score: number | null;
	readonly suggestedThreshold: number | null;
	readonly severalFacesInSelfie: boolean;
}

export interface Requirements {
	readonly policyVersion: string;
	readonly selfieRequired: boolean;
	// The optional selfie comparison: offered only when available, and never
	// to anyone in faceExcludedRegions (the server checks again).
	readonly faceAvailable: boolean;
	readonly facePolicyVersion: string;
	readonly faceExcludedRegions: readonly string[];
}
