// The state or province that issued a license or state ID, asked before any
// photo is taken (server: internal/identity/barcode_law.go). The server
// decides; these lists only shape the screen and must match it.
//   - New Hampshire and Rhode Island: passport only (their laws limit even
//     recording a license electronically).
//   - Texas, Virginia, Oregon, Nebraska, or a guest who opts out: the barcode
//     isn't read, so only the front of the card is needed.

export const ISSUERS: readonly (readonly [string, string])[] = [
	['AL', 'Alabama'],
	['AK', 'Alaska'],
	['AZ', 'Arizona'],
	['AR', 'Arkansas'],
	['CA', 'California'],
	['CO', 'Colorado'],
	['CT', 'Connecticut'],
	['DE', 'Delaware'],
	['DC', 'District of Columbia'],
	['FL', 'Florida'],
	['GA', 'Georgia'],
	['HI', 'Hawaii'],
	['ID', 'Idaho'],
	['IL', 'Illinois'],
	['IN', 'Indiana'],
	['IA', 'Iowa'],
	['KS', 'Kansas'],
	['KY', 'Kentucky'],
	['LA', 'Louisiana'],
	['ME', 'Maine'],
	['MD', 'Maryland'],
	['MA', 'Massachusetts'],
	['MI', 'Michigan'],
	['MN', 'Minnesota'],
	['MS', 'Mississippi'],
	['MO', 'Missouri'],
	['MT', 'Montana'],
	['NE', 'Nebraska'],
	['NV', 'Nevada'],
	['NH', 'New Hampshire'],
	['NJ', 'New Jersey'],
	['NM', 'New Mexico'],
	['NY', 'New York'],
	['NC', 'North Carolina'],
	['ND', 'North Dakota'],
	['OH', 'Ohio'],
	['OK', 'Oklahoma'],
	['OR', 'Oregon'],
	['PA', 'Pennsylvania'],
	['RI', 'Rhode Island'],
	['SC', 'South Carolina'],
	['SD', 'South Dakota'],
	['TN', 'Tennessee'],
	['TX', 'Texas'],
	['UT', 'Utah'],
	['VT', 'Vermont'],
	['VA', 'Virginia'],
	['WA', 'Washington'],
	['WV', 'West Virginia'],
	['WI', 'Wisconsin'],
	['WY', 'Wyoming'],
	['PR', 'Puerto Rico'],
	['GU', 'Guam'],
	['VI', 'U.S. Virgin Islands'],
	['AS', 'American Samoa'],
	['MP', 'Northern Mariana Islands'],
	['AB', 'Alberta (Canada)'],
	['BC', 'British Columbia (Canada)'],
	['MB', 'Manitoba (Canada)'],
	['NB', 'New Brunswick (Canada)'],
	['NL', 'Newfoundland and Labrador (Canada)'],
	['NS', 'Nova Scotia (Canada)'],
	['ON', 'Ontario (Canada)'],
	['PE', 'Prince Edward Island (Canada)'],
	['QC', 'Quebec (Canada)'],
	['SK', 'Saskatchewan (Canada)'],
	['NT', 'Northwest Territories (Canada)'],
	['NU', 'Nunavut (Canada)'],
	['YT', 'Yukon (Canada)']
];

// needsIssuer: licenses and state IDs carry a barcode; passports don't.
export function needsIssuer(kind: string): boolean {
	return kind === 'drivers_license' || kind === 'state_id';
}

export function submitPath(base: string, id: string, issuer: string, skip = false): string {
	const path = `${base}/sessions/${encodeURIComponent(id)}/submit`;
	const query = issuerQuery(issuer, skip);
	return query ? `${path}?${query}` : path;
}

export const PASSPORT_ONLY = ['NH', 'RI'];
export const NO_BARCODE = ['NE', 'NH', 'OR', 'RI', 'TX', 'VA'];

export function passportOnly(issuer: string): boolean {
	return PASSPORT_ONLY.includes(issuer);
}

export function readsBarcode(issuer: string, skip: boolean): boolean {
	return !skip && !NO_BARCODE.includes(issuer);
}

export function issuerQuery(issuer: string, skip: boolean): string {
	const query = new URLSearchParams();
	if (issuer) query.set('issuing_region', issuer);
	if (skip) query.set('barcode', 'skip');
	return query.toString();
}
