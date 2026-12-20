import prettier from 'eslint-config-prettier';
import path from 'node:path';
import js from '@eslint/js';
import type { AST, Rule } from 'eslint';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

const LINT_SUPPRESSION =
	/^\s*(eslint-(disable|enable)|svelte-ignore|@ts-(nocheck|expect-error|ignore)|prettier-ignore)\b/;
const STYLE_COMMENT_OPENER = '/*';
const MARKUP_COMMENT_OPENER = '<!--';
const SHEBANG = '#!';

const noComments: Rule.RuleModule = {
	meta: {
		type: 'suggestion',
		schema: [],
		messages: {
			banned:
				'Comments are banned. Name things so the code explains itself and put the why in the commit message.'
		}
	},
	create(context) {
		const { sourceCode } = context;
		const reported = new Set<number>();
		const report = (start: number, loc: AST.SourceLocation) => {
			if (reported.has(start)) return;
			reported.add(start);
			context.report({ loc, messageId: 'banned' });
		};
		return {
			Program() {
				for (const comment of sourceCode.getAllComments()) {
					if (!comment.range || !comment.loc) continue;
					const shebang = comment.range[0] === 0 && sourceCode.text.startsWith(SHEBANG);
					if (shebang || LINT_SUPPRESSION.test(comment.value)) continue;
					report(comment.range[0], comment.loc);
				}
			},
			SvelteHTMLComment(node: Rule.Node) {
				if (!node.range || !node.loc) return;
				const words = sourceCode.getText(node).slice(MARKUP_COMMENT_OPENER.length);
				if (!LINT_SUPPRESSION.test(words)) report(node.range[0], node.loc);
			},
			SvelteStyleElement(node: Rule.Node) {
				if (!node.range) return;
				const [styleStart] = node.range;
				const styles = sourceCode.getText(node);
				let offset = styles.indexOf(STYLE_COMMENT_OPENER);
				while (offset !== -1) {
					const start = styleStart + offset;
					const position = sourceCode.getLocFromIndex(start);
					report(start, { start: position, end: position });
					offset = styles.indexOf(STYLE_COMMENT_OPENER, offset + STYLE_COMMENT_OPENER.length);
				}
			}
		};
	}
};

export default defineConfig([
	includeIgnoreFile(gitignorePath),
	{ ignores: ['build/**', '.svelte-kit/**', '.impeccable/**'] },
	{
		ignores: ['vendor/**'],
		extends: [
			js.configs.recommended,
			ts.configs.strictTypeChecked,
			ts.configs.stylisticTypeChecked,
			svelte.configs.recommended,
			prettier,
			svelte.configs.prettier,
			{
				languageOptions: {
					globals: { ...globals.browser, ...globals.node },
					parserOptions: {
						projectService: true,
						extraFileExtensions: ['.svelte'],
						tsconfigRootDir: import.meta.dirname
					}
				}
			},
			{
				files: ['**/*.svelte', '**/*.svelte.ts'],
				languageOptions: { parserOptions: { parser: ts.parser } }
			},
			{
				rules: {
					'no-empty': ['error', { allowEmptyCatch: true }],
					'@typescript-eslint/consistent-type-imports': [
						'error',
						{ prefer: 'type-imports', fixStyle: 'inline-type-imports' }
					],
					'@typescript-eslint/no-unused-vars': [
						'error',
						{ argsIgnorePattern: '^_', varsIgnorePattern: '^_' }
					],
					'@typescript-eslint/restrict-template-expressions': [
						'error',
						{ allowNumber: true, allowBoolean: true }
					]
				}
			},
			{ ...ts.configs.disableTypeChecked, files: ['**/*.js', '**/*.cjs', '**/*.mjs'] },
			{
				files: ['**/*.cjs'],
				rules: { '@typescript-eslint/no-require-imports': 'off' }
			}
		]
	},
	{
		plugins: { betterguests: { rules: { 'no-comments': noComments } } },
		rules: { 'betterguests/no-comments': 'error' }
	}
]);
