import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isFlat, offsetOf, pointAt, readText, textRuns, type TreeNode } from './chipDom.ts';
import { markFor } from './messageChips.ts';

const guest = markFor('{guest_name}');
const code = markFor('{entry_code}');

interface Fake extends TreeNode {
	parentNode: Fake | null;
	childNodes: Fake[];
}

function node(partial: Partial<Fake>): Fake {
	const made: Fake = {
		nodeType: 1,
		nodeName: 'DIV',
		nodeValue: null,
		parentNode: null,
		childNodes: [],
		...partial
	};
	for (const child of made.childNodes) child.parentNode = made;
	return made;
}

function field(text: string): Fake {
	const children = textRuns(text).map((run) =>
		typeof run === 'string'
			? node({ nodeType: 3, nodeName: '#text', nodeValue: run })
			: node({
					nodeName: 'SPAN',
					dataset: { mark: run.mark },
					childNodes: [node({ nodeType: 3, nodeName: '#text', nodeValue: run.detail.label })]
				})
	);
	if (text.endsWith('\n')) children.push(node({ nodeName: 'BR', dataset: { end: 'true' } }));
	return node({ childNodes: children });
}

const SHAPES = [
	'',
	'plain',
	guest,
	`${guest}${code}`,
	`Hi ${guest}, welcome`,
	`line\n${code}\n${guest} end`,
	`${code}\n`,
	'trailing\n\n'
];

void test('what is drawn reads back as the same message', () => {
	for (const text of SHAPES) assert.equal(readText(field(text)), text);
});

void test('every caret position survives a trip to the page and back', () => {
	for (const text of SHAPES) {
		const root = field(text);
		for (let index = 0; index <= text.length; index += 1) {
			const point = pointAt(root, index);
			assert.equal(offsetOf(root, point.node, point.offset), index, `${text} at ${index}`);
		}
	}
});

void test('a caret inside a detail counts as before or after the whole detail', () => {
	const root = field(`a${guest}b`);
	const label = root.childNodes[1]?.childNodes[0];
	assert.ok(label);
	assert.equal(offsetOf(root, label, 0), 1);
	assert.equal(offsetOf(root, label, 4), 2);
});

void test('markup the browser adds on its own is noticed', () => {
	assert.equal(isFlat(field(`a${guest}`)), true);
	assert.equal(isFlat(node({ childNodes: [node({ nodeName: 'DIV' })] })), false);
});
