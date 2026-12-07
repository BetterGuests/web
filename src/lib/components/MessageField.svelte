<script lang="ts">
	import '#lib/stays/message-chip.css';
	import { onMount, untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { FILL_INS } from '#lib/stays/autoMessages.ts';
	import { isFlat, offsetOf, pointAt, readText, renderChips } from '#lib/stays/chipDom.ts';
	import {
		EditHistory,
		deletionNeedsControl,
		fitsLimit,
		isChipBeside,
		markFor,
		moveRange,
		replaceRange,
		toBody,
		toChipText,
		toReadableText,
		widenDeletion,
		type Detail,
		type Snapshot
	} from '#lib/stays/messageChips.ts';

	interface Props {
		value: string;
		limit: number;
		labelledby: string;
		placeholder: string;
	}

	let { value = $bindable(), limit, labelledby, placeholder }: Props = $props();

	const CLIPBOARD_TYPE = 'application/x-betterguests-message';

	let root = $state<HTMLDivElement>();
	let iconBank = $state<HTMLElement>();
	let empty = $state(untrack(() => value === ''));

	let text = '';
	let emitted: string | undefined;
	let history = new EditHistory({ text: '', anchor: 0, focus: 0 });
	let caret = { anchor: 0, focus: 0 };
	let composing = false;
	let dragged: { start: number; end: number } | null = null;

	function chipFor(mark: string, detail: Detail): HTMLElement {
		const chip = document.createElement('span');
		chip.className = 'bg-detail-chip';
		chip.contentEditable = 'false';
		chip.draggable = true;
		chip.dataset.mark = mark;
		const icon = iconBank?.querySelector(`[data-icon="${detail.icon}"] svg`);
		if (icon) chip.append(icon.cloneNode(true));
		chip.append(detail.label);
		return chip;
	}

	function chips(): HTMLElement[] {
		return root ? [...root.querySelectorAll<HTMLElement>('[data-mark]')] : [];
	}

	function markSelectedChips() {
		const start = Math.min(caret.anchor, caret.focus);
		const end = Math.max(caret.anchor, caret.focus);
		for (const chip of chips()) {
			if (!root) return;
			const at = offsetOf(root, chip, 0);
			chip.classList.toggle('selected', at >= start && at < end);
		}
	}

	function selectionInside(): Selection | null {
		const selection = window.getSelection();
		if (!root || !selection?.anchorNode || !selection.focusNode) return null;
		if (!root.contains(selection.anchorNode) || !root.contains(selection.focusNode)) return null;
		return selection;
	}

	function readSelection() {
		const selection = selectionInside();
		if (!root || !selection?.anchorNode || !selection.focusNode) return;
		caret = {
			anchor: offsetOf(root, selection.anchorNode, selection.anchorOffset),
			focus: offsetOf(root, selection.focusNode, selection.focusOffset)
		};
	}

	function select(anchor: number, focus = anchor) {
		caret = { anchor, focus };
		if (!root || document.activeElement !== root) return;
		const from = pointAt(root, anchor);
		const to = pointAt(root, focus);
		window
			.getSelection()
			?.setBaseAndExtent(from.node as Node, from.offset, to.node as Node, to.offset);
	}

	function selectedRange(): { start: number; end: number } {
		readSelection();
		return {
			start: Math.min(caret.anchor, caret.focus),
			end: Math.max(caret.anchor, caret.focus)
		};
	}

	function publish(next: string) {
		text = next;
		empty = next === '';
		emitted = toBody(next);
		value = emitted;
	}

	function show(snapshot: Snapshot) {
		if (!root) return;
		renderChips(root, snapshot.text, chipFor);
		publish(snapshot.text);
		select(snapshot.anchor, snapshot.focus);
		markSelectedChips();
	}

	function apply(next: Snapshot): boolean {
		if (!fitsLimit(text, next.text, limit)) return false;
		history.record(next);
		show(next);
		return true;
	}

	function replaceSelection(insert: string): boolean {
		const { start, end } = selectedRange();
		return apply(replaceRange(text, start, end, insert));
	}

	function adoptTyping() {
		if (!root) return;
		const next = readText(root);
		readSelection();
		const snapshot = { text: next, ...caret };
		const typedSpace = /\s/.test(next.charAt(caret.focus - 1));
		history.record(snapshot, { typing: !typedSpace });
		if (isFlat(root) && next !== '') publish(next);
		else show(snapshot);
	}

	function step(direction: 'undo' | 'redo') {
		const snapshot = direction === 'undo' ? history.undo() : history.redo();
		if (snapshot) show(snapshot);
	}

	function targetRange(event: InputEvent): { start: number; end: number } {
		const [range] = event.getTargetRanges();
		if (!root || !range) return selectedRange();
		return {
			start: offsetOf(root, range.startContainer, range.startOffset),
			end: offsetOf(root, range.endContainer, range.endOffset)
		};
	}

	function handleDeletion(event: InputEvent) {
		const selected = selectedRange();
		let range = selected.start === selected.end ? targetRange(event) : selected;
		if (range.start === range.end) {
			const direction = event.inputType.endsWith('Forward') ? 'forward' : 'backward';
			range = widenDeletion(text, selected.start, direction);
		}
		if (!deletionNeedsControl(text, range.start, range.end)) return;
		event.preventDefault();
		apply(replaceRange(text, range.start, range.end, ''));
	}

	function handleInsertion(event: InputEvent) {
		const data = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';
		const range = targetRange(event);
		const next = replaceRange(text, range.start, range.end, toChipText(data));
		if (!fitsLimit(text, next.text, limit)) {
			event.preventDefault();
		} else if (isChipBeside(text, range.start, range.end)) {
			event.preventDefault();
			apply(next);
		}
	}

	function handleBeforeInput(event: InputEvent) {
		const type = event.inputType;
		if (composing || event.isComposing) return;
		if (type === 'historyUndo' || type === 'historyRedo') {
			event.preventDefault();
			step(type === 'historyUndo' ? 'undo' : 'redo');
		} else if (type === 'insertParagraph' || type === 'insertLineBreak') {
			event.preventDefault();
			replaceSelection('\n');
		} else if (type.startsWith('format') || /FromPaste|FromDrop|ByDrag|ByCut/.test(type)) {
			event.preventDefault();
		} else if (type.startsWith('delete')) {
			handleDeletion(event);
		} else if (type.startsWith('insert')) {
			handleInsertion(event);
		}
	}

	function handleInput() {
		if (!composing) adoptTyping();
	}

	function handleCompositionEnd() {
		composing = false;
		adoptTyping();
	}

	function moveAcrossChip(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const backward = event.key === 'ArrowLeft';
		const { start, end } = selectedRange();
		if (!event.shiftKey && start !== end) return;
		const next = caret.focus + (backward ? -1 : 1);
		const crossed = text.slice(Math.min(caret.focus, next), Math.max(caret.focus, next));
		if (next < 0 || !crossed || !isChipBeside(crossed, 0, 1)) return;
		event.preventDefault();
		select(event.shiftKey ? caret.anchor : next, next);
		markSelectedChips();
	}

	function handleKey(event: KeyboardEvent) {
		const command = event.metaKey || event.ctrlKey;
		const key = event.key.toLowerCase();
		if (command && (key === 'z' || key === 'y')) {
			event.preventDefault();
			step(key === 'y' || event.shiftKey ? 'redo' : 'undo');
		} else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			moveAcrossChip(event);
		}
	}

	function fillClipboard(data: DataTransfer, start: number, end: number) {
		const picked = text.slice(start, end);
		data.setData(CLIPBOARD_TYPE, toBody(picked));
		data.setData('text/plain', toReadableText(picked));
	}

	function incomingText(data: DataTransfer): string {
		return toChipText(data.getData(CLIPBOARD_TYPE) || data.getData('text/plain'));
	}

	function handleCopy(event: ClipboardEvent) {
		const { start, end } = selectedRange();
		if (!event.clipboardData || start === end) return;
		event.preventDefault();
		fillClipboard(event.clipboardData, start, end);
		if (event.type === 'cut') apply(replaceRange(text, start, end, ''));
	}

	function handlePaste(event: ClipboardEvent) {
		event.preventDefault();
		if (!event.clipboardData) return;
		const insert = incomingText(event.clipboardData);
		if (insert) replaceSelection(insert);
	}

	function chipAt(target: EventTarget | null): HTMLElement | null {
		const element = target instanceof Node && !(target instanceof Element);
		const start = element ? target.parentElement : target;
		return start instanceof Element ? start.closest<HTMLElement>('[data-mark]') : null;
	}

	function selectChip(chip: HTMLElement) {
		if (!root) return;
		const at = offsetOf(root, chip, 0);
		root.focus({ preventScroll: true });
		select(at, at + 1);
		markSelectedChips();
	}

	function handleClick(event: MouseEvent) {
		const chip = chipAt(event.target);
		if (chip) selectChip(chip);
	}

	function handleDragStart(event: DragEvent) {
		const chip = chipAt(event.target);
		if (!root || !event.dataTransfer) return;
		if (chip) {
			const at = offsetOf(root, chip, 0);
			dragged = { start: at, end: at + 1 };
		} else {
			dragged = selectedRange();
		}
		fillClipboard(event.dataTransfer, dragged.start, dragged.end);
		event.dataTransfer.effectAllowed = 'copyMove';
	}

	function caretUnder(x: number, y: number): { node: Node; offset: number } | undefined {
		const finder: Partial<Pick<Document, 'caretPositionFromPoint'>> & {
			caretRangeFromPoint?: (x: number, y: number) => Range | null;
		} = document;
		const position = finder.caretPositionFromPoint?.call(document, x, y);
		if (position) return { node: position.offsetNode, offset: position.offset };
		const range = finder.caretRangeFromPoint?.call(document, x, y);
		return range ? { node: range.startContainer, offset: range.startOffset } : undefined;
	}

	function dropOffset(event: DragEvent): number {
		if (!root) return text.length;
		const chip = chipAt(event.target);
		if (chip) {
			const box = chip.getBoundingClientRect();
			return offsetOf(root, chip, event.clientX > box.left + box.width / 2 ? 1 : 0);
		}
		const point = caretUnder(event.clientX, event.clientY);
		return point ? offsetOf(root, point.node, point.offset) : text.length;
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		if (!root || !event.dataTransfer) return;
		const target = dropOffset(event);
		const source = dragged;
		dragged = null;
		root.focus({ preventScroll: true });
		if (source) apply(moveRange(text, source.start, source.end, target));
		else apply(replaceRange(text, target, target, incomingText(event.dataTransfer)));
	}

	function handleSelectionChange() {
		if (composing || !selectionInside()) return;
		readSelection();
		markSelectedChips();
	}

	export function insert(token: Detail['token']) {
		const field = root;
		if (!field) return;
		const focused = document.activeElement === field;
		if (focused) readSelection();
		const start = Math.min(caret.anchor, caret.focus);
		const end = Math.max(caret.anchor, caret.focus);
		if (!focused && !matchMedia('(pointer: coarse)').matches) field.focus({ preventScroll: true });
		if (apply(replaceRange(text, start, end, markFor(token)))) {
			chips()
				.find((chip) => offsetOf(field, chip, 0) === start)
				?.classList.add('fresh');
		}
	}

	export function focus() {
		root?.focus();
		select(caret.anchor, caret.focus);
	}

	function load(body: string) {
		const next = toChipText(body);
		const end = { text: next, anchor: next.length, focus: next.length };
		history = new EditHistory(end);
		text = next;
		empty = next === '';
		emitted = body;
		caret = { anchor: end.anchor, focus: end.focus };
		if (root) renderChips(root, next, chipFor);
	}

	$effect(() => {
		const body = value;
		if (root && body !== emitted)
			untrack(() => {
				load(body);
			});
	});

	onMount(() => {
		document.addEventListener('selectionchange', handleSelectionChange);
		return () => {
			document.removeEventListener('selectionchange', handleSelectionChange);
		};
	});
</script>

<span bind:this={iconBank} hidden>
	{#each FILL_INS as detail (detail.token)}
		<span data-icon={detail.icon}><Icon name={detail.icon} size={16} /></span>
	{/each}
</span>

<div
	bind:this={root}
	class="message-field"
	class:empty
	contenteditable="true"
	role="textbox"
	tabindex="0"
	aria-multiline="true"
	aria-required="true"
	aria-labelledby={labelledby}
	aria-placeholder={placeholder}
	data-placeholder={placeholder}
	spellcheck="true"
	autocapitalize="sentences"
	onbeforeinput={handleBeforeInput}
	oninput={handleInput}
	oncompositionstart={() => (composing = true)}
	oncompositionend={handleCompositionEnd}
	onkeydown={handleKey}
	oncopy={handleCopy}
	oncut={handleCopy}
	onpaste={handlePaste}
	onclick={handleClick}
	ondragstart={handleDragStart}
	ondragover={(event) => {
		event.preventDefault();
	}}
	ondrop={handleDrop}
	ondragend={() => (dragged = null)}
></div>

<style>
	.message-field {
		position: relative;
		box-sizing: border-box;
		width: 100%;
		min-height: 180px;
		padding: 12px 16px;
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		caret-color: var(--bg-ink);
		font-size: 16px;
		line-height: 1.9;
		overflow-wrap: anywhere;
		white-space: pre-wrap;
		cursor: text;
	}
	.message-field:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	.message-field::selection {
		background: color-mix(in srgb, var(--bg-ink) 18%, transparent);
	}
	.message-field.empty::before {
		position: absolute;
		color: var(--bg-ink-3);
		content: attr(data-placeholder);
		pointer-events: none;
	}
	.message-field :global(.bg-detail-chip) {
		cursor: grab;
		user-select: text;
		-webkit-user-select: text;
	}
	.message-field :global(.bg-detail-chip.selected) {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.message-field :global(.bg-detail-chip.selected::selection),
	.message-field :global(.bg-detail-chip.selected *::selection) {
		background: transparent;
		color: var(--bg-on-primary);
	}
	@media (prefers-reduced-motion: no-preference) {
		.message-field :global(.bg-detail-chip) {
			transition:
				background-color var(--bg-hover-time) var(--bg-hover-ease),
				color var(--bg-hover-time) var(--bg-hover-ease);
		}
		.message-field :global(.bg-detail-chip.fresh) {
			animation: bg-pop var(--spring-bouncy-time) var(--spring-bouncy);
		}
	}
</style>
