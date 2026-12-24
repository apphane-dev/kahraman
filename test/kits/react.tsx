import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { ReactNode, ComponentType } from 'react'
import { within } from 'storybook/test'
import { createActor, type ActorOptions, type StoryContext, type Canvas } from '../../src/index'
import { runPage, type Control } from './scenarios'
import { mountContext } from '../ui'

export function renderContext(element: ReactNode): StoryContext & { canvas: Canvas } {
	const context = mountContext((canvas) => {
		const root = createRoot(canvas)
		flushSync(() => root.render(element))
		return () => root.unmount()
	})

	return { ...context, canvas: within(context.canvasElement) }
}

export function actor(context: StoryContext, options: ActorOptions = {}) {
	const I = createActor(options)
	I.init(context)
	return I
}

export function render(element: ReactNode) {
	return actor(renderContext(element))
}

export async function renderPage(cases: Control<ComponentType>[]) {
	const I = render(
		<main>
			{cases.map(([name, Fixture]) => (
				<Fixture key={name} />
			))}
		</main>,
	)
	await runPage(I, cases)
}
