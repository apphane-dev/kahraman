import { configure, userEvent } from 'storybook/test'
import { onTestFinished } from 'vitest'
import { createActor, type StoryContext } from '../src/index'

configure({ asyncUtilTimeout: 5000 })

type Render = (canvas: HTMLElement) => () => void

export function mountContext(render: Render): StoryContext {
	const canvasElement = document.createElement('div')
	document.body.append(canvasElement)
	onTestFinished(() => canvasElement.remove())
	onTestFinished(render(canvasElement))
	return { canvasElement, userEvent: userEvent.setup() }
}

export function mount(render: Render) {
	const I = createActor()
	I.init(mountContext(render))
	return I
}
