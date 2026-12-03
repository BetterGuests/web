export const DOCUMENT_ONLY_VERSION = 'native-id-2026-11-29';
export const FACE_VERSION = 'native-id-face-2026-12-03';

export interface DisclosureItem {
	readonly heading: string;
	readonly body: string;
}

const DOCUMENT_ITEMS: readonly DisclosureItem[] = [
	{
		heading: 'Why we ask',
		body: 'BetterGuest asks guests and hosts to show a government ID before booking or hosting, so everyone knows a real person is on the other side.'
	},
	{
		heading: 'What we collect',
		body: 'Photos of your driver’s license or state ID (front and back), or your passport photo page. The back of a license is needed for its barcode.'
	},
	{
		heading: 'How it’s checked',
		body: 'Our own server reads the barcode or the passport’s machine-readable lines, then a BetterGuest team member looks at the photos. You can choose not to have your barcode read; we then review the front of your ID instead, and that never stops you from booking. Some states’ IDs are never read (Nebraska, Oregon, Texas, Virginia), and New Hampshire and Rhode Island residents use a passport. We don’t scan or measure your face, we don’t ask for a selfie, and we don’t send your ID to any other company or to AI services.'
	},
	{
		heading: 'What we keep',
		body: 'The result and the document type. For a passport, also the issuing country and the month it expires. We don’t keep your name, document number, birth date or anything read from a license barcode.'
	},
	{
		heading: 'When photos are deleted',
		body: 'Right after a decision, or if you cancel or the check expires. If no one has reviewed them within 7 days, they’re deleted and you can try again.'
	},
	{
		heading: 'What it means',
		body: 'A passed check means our team reviewed a government ID for this account. It isn’t a background check, and it doesn’t guarantee anyone’s behavior.'
	},
	{
		heading: 'Your choices',
		body: 'You can cancel before sending, or withdraw a check that is waiting for review. Withdrawing deletes your photos right away, and you can start again with ID only. You can also ask us a question, or try again if your check isn’t accepted. If you can’t use a camera, you can choose photos you already have.'
	}
];

const FACE_CHANGES: Record<string, string> = {
	'What we collect':
		'Photos of your driver’s license or state ID (front and back), or your passport photo page, and a selfie. The back of a license is needed for its barcode.',
	'How it’s checked':
		'Our own server reads the barcode or the passport’s machine-readable lines. It also measures the face in your selfie and the face on your ID, and scores how alike they are. A BetterGuest team member looks at the photos and the score and makes the decision. The score never passes or fails you by itself. If your license is from a state where we don’t offer this, we don’t measure your face. We don’t send your ID or selfie to any other company or to AI services.',
	'What we keep':
		'The result and the document type. For a passport, also the issuing country and the month it expires. The face measurements are used for one comparison and not saved. We keep the similarity score, whether a comparison was possible and whether more than one face was in the selfie only until a team member decides your check; then we erase them, unless the law requires us to hold them. We don’t keep your name, document number, birth date or anything read from a license barcode.',
	'When photos are deleted':
		'Your ID photos and selfie are deleted right after a decision, or if you cancel or the check expires. If no one has reviewed them within 7 days, they’re deleted and you can try again. A legal hold can require us to keep them longer. Copies in backups remain until the backups expire.'
};

const FACE_ITEMS: readonly DisclosureItem[] = [
	{
		heading: 'Your face is biometric information',
		body: 'Comparing your selfie with your ID means measuring your face. We use it only to help check your ID. We don’t sell it or profit from it. It’s offered only to adults who live in, and are now in, a state where we offer it, and never in Colorado, Illinois, Maryland, Oregon, Texas or Washington. This check is optional. If you don’t agree, choose ID only. Our biometric data policy is at better-guests.com/biometric-policy.'
	},
	...DOCUMENT_ITEMS.map((item) => ({
		heading: item.heading,
		body: FACE_CHANGES[item.heading] ?? item.body
	}))
];

export interface Disclosure {
	readonly items: readonly DisclosureItem[];
	readonly consentLabel: string;
}

const DISCLOSURES: Record<string, Disclosure> = {
	[DOCUMENT_ONLY_VERSION]: {
		items: DOCUMENT_ITEMS,
		consentLabel:
			'I agree to BetterGuest collecting and reviewing photos of my ID as described above.'
	},
	[FACE_VERSION]: {
		items: FACE_ITEMS,
		consentLabel:
			'I give my written consent, signed electronically by checking this box, for BetterGuest to collect my ID photos and selfie, measure and compare the faces in them, and keep the result as described above.'
	}
};

export function disclosureFor(policyVersion: string): Disclosure | null {
	return Object.hasOwn(DISCLOSURES, policyVersion) ? (DISCLOSURES[policyVersion] ?? null) : null;
}
