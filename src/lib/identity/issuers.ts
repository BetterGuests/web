// The state or province that issued a license or state ID. The server needs
// it before reading the barcode, because some states (New Hampshire, Rhode
// Island) restrict scanning their licenses; for those, a team member
// reviews the photos only (server: internal/identity/barcode_law.go).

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

export function submitPath(base: string, id: string, issuer: string): string {
	const path = `${base}/sessions/${encodeURIComponent(id)}/submit`;
	return issuer ? `${path}?issuing_region=${encodeURIComponent(issuer)}` : path;
}
