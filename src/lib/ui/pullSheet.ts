export function pullsSheetDown(deltaX: number, deltaY: number, listScrollTop: number): boolean {
	return listScrollTop <= 0 && deltaY > 0 && deltaY > Math.abs(deltaX);
}
