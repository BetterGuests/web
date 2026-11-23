import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const UNBUILT_ROUTES = new Set(['/saved', '/messages', '/trips']);
const NOT_FOUND = 404;

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter(),
			prerender: {
				handleHttpError: ({ path, status, message }) => {
					if (status === NOT_FOUND && UNBUILT_ROUTES.has(path)) return;
					throw new Error(message);
				}
			}
		})
	],
	optimizeDeps: { exclude: ['maplibre-gl'] },
	resolve: { dedupe: ['maplibre-gl', '@coet/map'] },
	server: {
		fs: {
			allow: ['./vendor/COETMap']
		}
	}
});
