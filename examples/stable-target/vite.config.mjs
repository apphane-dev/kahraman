import { defineConfig } from 'vite-plus'

export default defineConfig({
	build: { outDir: '../../.var/stable-target', emptyOutDir: false, modulePreload: false },
	plugins: [
		{
			name: 'standalone-demo',
			transformIndexHtml(html, { bundle }) {
				const entry = Object.values(bundle).find((file) => file.type === 'chunk' && file.isEntry)
				const script = entry.code.replaceAll(/<\/script/gi, '<\\/script')
				delete bundle[entry.fileName]
				return html.replace(
					/<script type="module"[^>]+><\/script>/,
					() => `<script type="module">${script}</script>`,
				)
			},
		},
	],
})
