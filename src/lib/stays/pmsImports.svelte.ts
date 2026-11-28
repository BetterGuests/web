export const pmsImports = $state({ count: 0 });

export function notePmsImport(): void {
	pmsImports.count += 1;
}
