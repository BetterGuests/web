export function passesGuard(typed: string, word: string): boolean {
	return word === '' || typed.trim().toLowerCase() === word.toLowerCase();
}
