export const QUIET_HOURS_RULE = 'Quiet hours: 10:00 PM to 8:00 AM';
export const PETS_ALLOWED_RULE = 'Pets allowed';

export const CHECK_IN_WINDOW = { earliest: '14:00', latest: '18:00' } as const;
export const CHECK_OUT_WINDOW = { earliest: '10:00', latest: '12:00' } as const;

const TIME_STEP_MINUTES = 30;

export interface RuleOption {
	readonly key: string;
	readonly label: string;
	readonly template: string;
	readonly choices: readonly (readonly string[])[];
	readonly defaults: readonly string[];
}

export interface RuleDraft {
	readonly option: RuleOption;
	on: boolean;
	values: string[];
}

export function hostRules(rules: readonly string[], rulesSet: boolean): string[] {
	return rulesSet || rules.length > 0 ? [...rules] : [QUIET_HOURS_RULE];
}

export function ruleTitle(option: RuleOption, values: readonly string[]): string {
	return values.reduce((title, value, slot) => title.replace(`{${slot}}`, value), option.template);
}

function pickedValues(option: RuleOption, title: string): string[] | null {
	const combinations = option.choices.reduce<string[][]>(
		(partial, choices) => partial.flatMap((values) => choices.map((choice) => [...values, choice])),
		[[]]
	);
	return combinations.find((values) => ruleTitle(option, values) === title) ?? null;
}

export function draftRules(options: readonly RuleOption[], rules: readonly string[]): RuleDraft[] {
	return options.map((option) => {
		const saved = rules.map((title) => pickedValues(option, title)).find((values) => values);
		return { option, on: !!saved, values: saved ?? [...option.defaults] };
	});
}

export function draftedRules(drafts: readonly RuleDraft[]): string[] {
	return drafts.filter((draft) => draft.on).map((draft) => ruleTitle(draft.option, draft.values));
}

export function unlistedRules(options: readonly RuleOption[], rules: readonly string[]): string[] {
	return rules.filter((title) => !options.some((option) => pickedValues(option, title)));
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

const timeAt = (minutes: number) =>
	[Math.floor(minutes / 60), minutes % 60].map((part) => String(part).padStart(2, '0')).join(':');

export function timesWithin(
	window: { readonly earliest: string; readonly latest: string },
	saved: string
): string[] {
	const first = minutesOf(window.earliest);
	const steps = (minutesOf(window.latest) - first) / TIME_STEP_MINUTES;
	const times = Array.from({ length: steps + 1 }, (_, step) =>
		timeAt(first + step * TIME_STEP_MINUTES)
	);
	const keepsSaved = saved >= window.earliest && saved <= window.latest && !times.includes(saved);
	return keepsSaved ? [...times, saved].sort() : times;
}
