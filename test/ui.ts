import { userEvent } from 'storybook/test'
import { onTestFinished } from 'vitest'
import { createActor } from '../src/index'

export function mount(render: (canvas: HTMLElement) => () => void) {
	const canvasElement = document.createElement('div')
	document.body.append(canvasElement)
	onTestFinished(() => canvasElement.remove())
	onTestFinished(render(canvasElement))
	const I = createActor()
	I.init({ canvasElement, userEvent: userEvent.setup() })
	return I
}
