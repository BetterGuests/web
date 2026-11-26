export type Relationship = 'owner' | 'company_owner' | 'property_manager' | 'renter';
export type DocumentType = 'utility_bill' | 'deed' | 'lease' | 'property_tax_bill';
export type AttachmentKind =
	'company_registration' | 'signing_authorization' | 'management_agreement' | 'landlord_permission';

export interface AttachmentRule {
	readonly kind: AttachmentKind;
	readonly label: string;
	readonly required: boolean;
}

export interface AuthorityRule {
	readonly value: Relationship;
	readonly label: string;
	readonly documents: readonly DocumentType[];
	readonly attachments: readonly AttachmentRule[];
	readonly needsOwner: boolean;
}

const OWNERSHIP_DOCUMENTS: readonly DocumentType[] = ['deed', 'property_tax_bill', 'utility_bill'];

const OWNER_RULE: AuthorityRule = {
	value: 'owner',
	label: 'I own it',
	documents: OWNERSHIP_DOCUMENTS,
	attachments: [],
	needsOwner: false
};

export const AUTHORITY_RULES: readonly AuthorityRule[] = [
	OWNER_RULE,
	{
		value: 'company_owner',
		label: 'My company or LLC owns it',
		documents: OWNERSHIP_DOCUMENTS,
		attachments: [
			{
				kind: 'company_registration',
				label: 'Company registration that names you',
				required: true
			},
			{
				kind: 'signing_authorization',
				label: 'Letter letting you act for the company, if the registration does not name you',
				required: false
			}
		],
		needsOwner: false
	},
	{
		value: 'property_manager',
		label: 'I manage it for the owner',
		documents: OWNERSHIP_DOCUMENTS,
		attachments: [
			{ kind: 'management_agreement', label: 'Signed management agreement', required: true }
		],
		needsOwner: true
	},
	{
		value: 'renter',
		label: 'I rent it',
		documents: ['lease'],
		attachments: [
			{
				kind: 'landlord_permission',
				label: 'Landlord’s written permission for short stays',
				required: true
			}
		],
		needsOwner: true
	}
];

export function authorityRule(value: string): AuthorityRule {
	return AUTHORITY_RULES.find((rule) => rule.value === value) ?? OWNER_RULE;
}

export interface OwnerDetails {
	readonly name: string;
	readonly contact: string;
	readonly expiresOn: string;
}

export function missingFromSubmission(
	rule: AuthorityRule,
	hasDocument: boolean,
	chosen: readonly AttachmentKind[],
	owner: OwnerDetails,
	today: string
): string {
	if (!hasDocument) return 'Choose the main document.';
	const absent = rule.attachments.find((entry) => entry.required && !chosen.includes(entry.kind));
	if (absent) return `Add: ${absent.label}.`;
	if (!rule.needsOwner) return '';
	if (!owner.name.trim()) return 'Add the owner’s name.';
	if (owner.contact.trim().length < 3) return 'Add the owner’s email or phone number.';
	if (!owner.expiresOn || owner.expiresOn < today) {
		return 'Add the date your permission ends, today or later.';
	}
	return '';
}
