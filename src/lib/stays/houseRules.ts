export const QUIET_HOURS_RULE = 'Quiet hours: 10:00 PM to 8:00 AM';
export const MAX_RULES = 50;
export const MAX_RULE_LENGTH = 120;

export function hostRules(rules: readonly string[], rulesSet: boolean): string[] {
	return rulesSet || rules.length > 0 ? [...rules] : [QUIET_HOURS_RULE];
}

export function cleanRules(rules: readonly string[]): string[] {
	return rules.map((rule) => rule.trim()).filter(Boolean);
}
