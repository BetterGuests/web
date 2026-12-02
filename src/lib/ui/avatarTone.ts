export const AVATAR_TONES = [
	'#b3402e',
	'#9a5200',
	'#5f6b12',
	'#1d7a4c',
	'#0d7377',
	'#2563b8',
	'#6246b5',
	'#a8366f'
] as const;

const HASH_STEP = 31;

export function avatarTone(name: string): string {
	const [firstName = ''] = name.trim().toLowerCase().split(/\s+/);
	let hash = 0;
	for (const character of firstName) {
		hash = (hash * HASH_STEP + (character.codePointAt(0) ?? 0)) >>> 0;
	}
	return AVATAR_TONES[hash % AVATAR_TONES.length] ?? AVATAR_TONES[0];
}
