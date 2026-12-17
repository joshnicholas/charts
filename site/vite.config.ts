import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// This builds to a plain folder of HTML/CSS/JS files (no server needed),
// so it can be deployed straight to GitHub Pages at joshnicholas.github.io/charts.
export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ fallback: undefined }),
			paths: {
				base: process.env.NODE_ENV === 'production' ? '/charts' : ''
			}
		})
	],
	server: {
		// Chart routes import JSON data files from ../data, which is
		// outside this site/ folder, so Vite needs permission to read it.
		fs: { allow: ['..'] }
	}
});
