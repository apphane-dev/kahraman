// Vite loads `?raw` imports as the file's text.
declare module '*?raw' {
	const text: string
	export default text
}
declare module '@awesome.me/webawesome/dist/styles/webawesome.css'
