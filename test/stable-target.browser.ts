import { expect, onTestFinished, test, vi } from 'vitest'
import { button } from '../src'
import { mount } from './ui'

const messages = button('New messages')
const frame = () => new Promise(requestAnimationFrame)

function setup() {
	const target = document.createElement('button')
	target.style.cssText = 'position:fixed;left:20px;top:20px;width:160px;height:40px'
	target.innerHTML = '<span>New messages</span>'
	const toast = document.createElement('button')
	toast.style.cssText = target.style.cssText
	toast.ariaLabel = 'Close confirmation'
	toast.hidden = true
	const I = mount((canvas) => {
		canvas.append(target, toast)
		return () => {}
	})
	return { I, target, toast }
}

// Seen in: https://github.com/reatomized/slack/blob/35ceb27e8559b3315dc9d9e3161e9e12c2e7691b/specs/backlog/a-confirmation-moves-the-new-messages-button.md
test('a click follows the button but the first miss survives its return', async () => {
	const { I, target, toast } = setup()
	const clicked = vi.fn()
	target.addEventListener('click', clicked)
	await expect(
		I.seeStableTarget(messages, async () => {
			target.style.left = '200px'
			toast.hidden = false
			await frame()
			toast.hidden = true
			await frame()
			await I.click(messages)
			target.style.left = '20px'
		}),
	).rejects.toThrow(
		/button "New messages" missed at \(100, 40\)\nFirst miss at frame 1 .*button "Close confirmation"/,
	)
	expect(clicked).toHaveBeenCalledOnce()
})

// Seen in: https://github.com/reatom/reatom/blob/d1a0351c93053013d4bc243bc50933c3086dc3bd/examples/zvezdolov/src/ui/Experiment.tsx#L851-L878
test('a button can shrink and change its name while the same node receives the hit', async () => {
	const { I, target } = setup()
	target.textContent = 'Subtract 2'
	const action = button('Subtract 2')
	target.addEventListener('click', () => {
		target.style.scale = '0.8 1'
		target.textContent = 'Undo'
	})
	await I.seeStableTarget(action, async () => {
		await I.click(action)
		await frame()
		expect(await I.see(button('Undo'))).toBe(target)
	})
})

// Seen in: https://dom.spec.whatwg.org/#dom-node-contains
test('a replacement with the same name and position loses the original target', async () => {
	const { I, target } = setup()
	await expect(
		I.seeStableTarget(messages, () => {
			target.replaceWith(target.cloneNode(true))
		}),
	).rejects.toThrow('First miss at end')
})

// Seen in: https://www.w3.org/TR/webdriver2/#interactability
test('an obstructed starting point fails before the action', async () => {
	const { I, toast } = setup()
	toast.hidden = false
	const action = vi.fn()
	await expect(I.seeStableTarget(messages, action)).rejects.toThrow(
		/First miss at start .*button "Close confirmation"/,
	)
	expect(action).not.toHaveBeenCalled()
})

// Seen in: https://drafts.csswg.org/cssom-view/#dom-document-elementfrompoint
test('an overlay intercepts the point even if the button never moves', async () => {
	const { I, toast } = setup()
	await expect(
		I.seeStableTarget(messages, () => {
			toast.hidden = false
		}),
	).rejects.toThrow(/First miss at end .*button "Close confirmation"/)
})

// Seen in: https://www.w3.org/TR/webdriver2/#dfn-in-view-center-point
test('the visible center can still hit a child when the button grows', async () => {
	const { I, target } = setup()
	target.style.left = '-100px'
	target.firstElementChild!.setAttribute('style', 'position:absolute;inset:0')
	await I.seeStableTarget(messages, async () => {
		target.style.width = '200px'
		await frame()
	})
})

// Seen in: https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html#dom-animationframeprovider-cancelanimationframe
test('a failed action stops sampling and keeps its error', async () => {
	const { I } = setup()
	const failure = new Error('Action failed')
	const hits = vi.spyOn(document, 'elementFromPoint')
	onTestFinished(() => hits.mockRestore())
	await expect(
		I.seeStableTarget(messages, async () => {
			await frame()
			throw failure
		}),
	).rejects.toBe(failure)
	hits.mockClear()
	await frame()
	expect(hits).not.toHaveBeenCalled()
})
