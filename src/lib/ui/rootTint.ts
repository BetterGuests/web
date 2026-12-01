export function tintRoot(color: string): () => void {
	const roots = [document.documentElement, document.body];
	for (const root of roots) root.style.backgroundColor = color;
	return () => {
		for (const root of roots) root.style.backgroundColor = '';
	};
}
