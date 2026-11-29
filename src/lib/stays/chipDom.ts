import { segmentsOf, type Detail } from './messageChips.ts';

const TEXT_NODE = 3;
const CARET_ANCHOR = '\u200B';
const CARET_ANCHORS = /\u200B/g;

export interface TreeNode {
	readonly nodeType: number;
	readonly nodeName: string;
	readonly nodeValue: string | null;
	readonly parentNode: TreeNode | null;
	readonly childNodes: ArrayLike<TreeNode>;
	readonly dataset?: { readonly mark?: string; readonly end?: string };
}

export interface Point {
	readonly node: TreeNode;
	readonly offset: number;
}

function childrenOf(node: TreeNode): TreeNode[] {
	return Array.from(node.childNodes);
}

function clean(value: string): string {
	return value.replace(CARET_ANCHORS, '');
}

export function readText(node: TreeNode): string {
	if (node.nodeType === TEXT_NODE) return clean(node.nodeValue ?? '');
	if (node.dataset?.mark) return node.dataset.mark;
	if (node.nodeName === 'BR') return node.dataset?.end ? '' : '\n';
	return childrenOf(node).map(readText).join('');
}

function lengthOf(nodes: readonly TreeNode[]): number {
	return nodes.reduce((total, node) => total + readText(node).length, 0);
}

function lengthBefore(root: TreeNode, node: TreeNode): number {
	let total = 0;
	let current = node;
	while (current !== root && current.parentNode) {
		const siblings = childrenOf(current.parentNode);
		total += lengthOf(siblings.slice(0, siblings.indexOf(current)));
		current = current.parentNode;
	}
	return total;
}

function chipAround(root: TreeNode, node: TreeNode): TreeNode | undefined {
	let current: TreeNode | null = node;
	while (current && current !== root) {
		if (current.dataset?.mark) return current;
		current = current.parentNode;
	}
	return undefined;
}

export function offsetOf(root: TreeNode, node: TreeNode, offset: number): number {
	const chip = chipAround(root, node);
	if (chip) return lengthBefore(root, chip) + (offset > 0 ? 1 : 0);
	const within =
		node.nodeType === TEXT_NODE
			? clean((node.nodeValue ?? '').slice(0, offset)).length
			: lengthOf(childrenOf(node).slice(0, offset));
	return lengthBefore(root, node) + within;
}

function rawOffset(value: string, wanted: number): number {
	let raw = 0;
	let seen = 0;
	while (raw < value.length && (seen < wanted || value[raw] === CARET_ANCHOR)) {
		if (value[raw] !== CARET_ANCHOR) seen += 1;
		raw += 1;
	}
	return raw;
}

export function pointAt(root: TreeNode, index: number): Point {
	const children = childrenOf(root);
	let passed = 0;
	for (const [position, child] of children.entries()) {
		const length = readText(child).length;
		if (child.nodeType === TEXT_NODE) {
			if (index <= passed + length) {
				return { node: child, offset: rawOffset(child.nodeValue ?? '', index - passed) };
			}
		} else if (index <= passed && length > 0) {
			return { node: root, offset: position };
		}
		passed += length;
	}
	const sentinel = children.at(-1)?.dataset?.end ? 1 : 0;
	return { node: root, offset: children.length - sentinel };
}

export function isFlat(root: TreeNode): boolean {
	return childrenOf(root).every(
		(child) => child.nodeType === TEXT_NODE || Boolean(child.dataset?.mark ?? child.dataset?.end)
	);
}

export function textRuns(text: string): (string | { mark: string; detail: Detail })[] {
	const runs: (string | { mark: string; detail: Detail })[] = [];
	const segments = segmentsOf(text);
	segments.forEach((segment, position) => {
		if (segment.kind === 'text') {
			const lead = segments[position - 1] && segment.text.startsWith('\n') ? CARET_ANCHOR : '';
			const trail = segments[position + 1] && segment.text.endsWith('\n') ? CARET_ANCHOR : '';
			runs.push(lead + segment.text + trail);
			return;
		}
		if (segments[position - 1]?.kind !== 'text') runs.push(CARET_ANCHOR);
		runs.push({ mark: segment.mark, detail: segment.detail });
		if (!segments[position + 1]) runs.push(CARET_ANCHOR);
	});
	return runs;
}

export function renderChips(
	root: HTMLElement,
	text: string,
	makeChip: (mark: string, detail: Detail) => Node
) {
	const nodes = textRuns(text).map((run) =>
		typeof run === 'string' ? document.createTextNode(run) : makeChip(run.mark, run.detail)
	);
	if (text.endsWith('\n')) {
		const sentinel = document.createElement('br');
		sentinel.dataset.end = 'true';
		nodes.push(sentinel);
	}
	root.replaceChildren(...nodes);
}
