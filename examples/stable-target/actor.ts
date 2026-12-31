import type { BaseActor, DefiniteLocator } from '../../src'

function describe(element: Element | null) {
	if (!element) {
		return 'no element'
	}
	const id = element.id ? `#${element.id}` : ''
	const label = element.getAttribute('aria-label')
	return element.localName + id + (label ? ` "${label}"` : '')
}

export const withStableTarget = (I: Pick<BaseActor, 'see'>) => ({
	async seeStableTarget(locator: DefiniteLocator, during: () => void | Promise<void>) {
		const target = await I.see(locator)
		const name = locator.__label ?? describe(target)
		const doc = target.ownerDocument
		const view = doc.defaultView!
		const rect = target.getBoundingClientRect()
		const left = Math.max(0, rect.left)
		const right = Math.min(doc.documentElement.clientWidth, rect.right)
		const top = Math.max(0, rect.top)
		const bottom = Math.min(doc.documentElement.clientHeight, rect.bottom)
		if (right <= left || bottom <= top) {
			throw new Error(`${name} has no point inside the viewport`)
		}

		const x = (left + right) / 2
		const y = (top + bottom) / 2
		const start = view.performance.now()
		function miss(phase: string) {
			const hit = doc.elementFromPoint(x, y)
			if (!target.contains(hit)) {
				const ms = Math.round(view.performance.now() - start)
				return new Error(
					`${name} missed at (${x}, ${y})\nFirst miss at ${phase} (+${ms} ms) → ${describe(hit)}`,
				)
			}
		}

		const initial = miss('start')
		if (initial) {
			throw initial
		}

		let firstMiss: Error | undefined
		let frame = 0
		function sample() {
			firstMiss = miss(`frame ${++frame}`)
			if (!firstMiss) {
				pending = view.requestAnimationFrame(sample)
			}
		}
		let pending = view.requestAnimationFrame(sample)
		try {
			await during()
			firstMiss ??= miss('end')
			if (firstMiss) {
				throw firstMiss
			}
		} finally {
			view.cancelAnimationFrame(pending)
		}
	},
})
