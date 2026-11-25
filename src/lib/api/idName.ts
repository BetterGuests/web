export interface IdNameParts {
	readonly first?: string;
	readonly middle?: string;
	readonly last?: string;
	readonly suffix?: string;
}

export function fullIdName({ first, middle, last, suffix }: IdNameParts): string | undefined {
	return [first, middle, last, suffix].filter(Boolean).join(' ') || undefined;
}
