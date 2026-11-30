// The words a person agrees to before the native ID check starts. The
// server records POLICY_VERSION with their consent and refuses any other
// version, so change both (here and internal/identity/domain.go on the
// server) whenever this text changes.
//
// STATUS: DRAFT WORDING, NOT REVIEWED BY A LAWYER, NOT LEGAL ADVICE.
// Must be approved before NATIVE_ID_CHECK is turned on
// (server docs/identity/LEGAL_REVIEW_CHECKLIST.md, question 6).
// The feature flag NATIVE_ID_CHECK keeps this page off until counsel approves.
export const POLICY_VERSION = 'native-id-2026-11-29';

export interface DisclosureItem {
	readonly heading: string;
	readonly body: string;
}

export const DISCLOSURE: readonly DisclosureItem[] = [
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
		body: 'Our own server reads the barcode or the passport’s machine-readable lines, then a BetterGuest team member looks at the photos. We don’t scan or measure your face, we don’t ask for a selfie, and we don’t send your ID to any other company or to AI services.'
	},
	{
		heading: 'What we keep',
		body: 'The result and the document type. For a passport, also the issuing country and the month it expires. We don’t keep your name, document number, birth date or anything read from a license barcode.'
	},
	{
		heading: 'When photos are deleted',
		body: 'Within minutes of a decision, or if you cancel or the check expires. If no one has reviewed them within 7 days, they’re deleted and you can try again.'
	},
	{
		heading: 'What it means',
		body: 'A passed check means our team reviewed a government ID for this account. It isn’t a background check, and it doesn’t guarantee anyone’s behavior.'
	},
	{
		heading: 'Your choices',
		body: 'You can cancel before sending, ask us a question, or try again if your check isn’t accepted. If you can’t use a camera, you can choose photos you already have.'
	}
];

export const CONSENT_LABEL =
	'I agree to BetterGuest collecting and reviewing photos of my ID as described above.';
