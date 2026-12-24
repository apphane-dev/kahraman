import { test } from 'vitest'
import { renderContext, actor } from './kits/react'
import { button, role, text } from '../src/index'
import { useState } from 'react'
import { expect } from 'storybook/test'
// Actions against a target an overlay hides for a moment, as a closing modal
// keeps aria-hidden on the page until its exit animation ends.

const hideMs = 200

const Overlay = () => {
	const [hidden, setHidden] = useState(false)
	const [clicks, setClicks] = useState(0)
	const flash = () => {
		setHidden(true)
		setTimeout(() => setHidden(false), hideMs)
	}
	return (
		<>
			<button onClick={flash}>Flash overlay</button>
			<div aria-hidden={hidden} role="group" aria-label="Area">
				<button onClick={() => setClicks((n) => n + 1)}>Target</button>
				<label>
					Note <input />
				</label>
				<button>Twin</button>
				<button>Twin</button>
			</div>
			<p>Clicked {clicks}</p>
		</>
	)
}

const flash = button('Flash overlay')
const target = button('Target')

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/action-wait.stories.tsx
test('click waits for the target and clicks once', async () => {
	const context = renderContext(<Overlay />)
	const I = actor(context)
	await I.click(flash)
	await I.click(target)
	await I.see(text('Clicked 1'))
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/action-wait.stories.tsx
test('fill waits for the target', async () => {
	const context = renderContext(<Overlay />)
	const I = actor(context)
	const note = role('textbox', 'Note')
	await I.click(flash)
	await I.fill(note, 'Ready')
	await I.seeInField(note, 'Ready')
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/action-wait.stories.tsx
test('actionTimeout 0 disables the wait', async () => {
	const context = renderContext(<Overlay />)
	const I = actor(context, { actionTimeout: 0 })
	await I.click(flash)
	await expect(I.click(target)).rejects.toThrow(
		'Unable to find an accessible element with the role "button" and name "Target"',
	)
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/action-wait.stories.tsx
test('an ambiguous locator fails without waiting', async () => {
	const context = renderContext(<Overlay />)
	const I = actor(context, { actionTimeout: 5000 })
	const start = performance.now()
	await expect(I.click(button('Twin'))).rejects.toThrow('Found multiple elements')
	expect(performance.now() - start).toBeLessThan(1000)
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/action-wait.stories.tsx
test('a waiting action locator respects actionTimeout 0', async () => {
	const context = renderContext(<Overlay />)
	const I = actor(context, { actionTimeout: 0 })
	await I.click(flash)
	await expect(I.click(target.wait())).rejects.toThrow('Unable to find')
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/action-wait.stories.tsx
test('a waiting scope respects actionTimeout 0', async () => {
	const context = renderContext(<Overlay />)
	const I = actor(context, { actionTimeout: 0 })
	await I.click(flash)
	await expect(I.click(target.within(role('group', 'Area').wait()))).rejects.toThrow(
		'Unable to find',
	)
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/action-wait.stories.tsx
test('a missing waiting locator cannot add a Testing Library timeout', async () => {
	const context = renderContext(<Overlay />)
	const I = actor(context, { actionTimeout: 25 })
	const start = performance.now()
	await expect(I.click(button('Never rendered').wait())).rejects.toThrow('Unable to find')
	expect(performance.now() - start).toBeLessThan(500)
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/action-wait.stories.tsx
test('a waiting locator cannot wait for an ambiguity to disappear', async () => {
	const context = renderContext(<Overlay />)
	const I = actor(context)
	const twins = context.canvasElement.querySelectorAll('button')
	const twin = [...twins].findLast((element) => element.textContent === 'Twin')
	expect(twin).toBeInstanceOf(HTMLButtonElement)
	const timer = setTimeout(() => twin?.remove(), 200)
	try {
		await expect(I.click(button('Twin').wait())).rejects.toThrow('Found multiple elements')
	} finally {
		clearTimeout(timer)
	}
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/action-wait.stories.tsx
test('see still honors an explicitly waiting locator', async () => {
	const context = renderContext(<Overlay />)
	const I = actor(context, { actionTimeout: 0 })
	await I.click(flash)
	await I.see(target.wait())
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/action-wait.stories.tsx
test('a waiting text locator also respects the action budget', async () => {
	const context = renderContext(<Overlay />)
	const I = actor(context, { actionTimeout: 25 })
	const start = performance.now()
	await expect(I.click(text('Never rendered text').wait())).rejects.toThrow('Unable to find')
	expect(performance.now() - start).toBeLessThan(500)
})
