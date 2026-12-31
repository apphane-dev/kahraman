import { expect, onTestFinished, test, vi } from 'vitest'
import { withStableTarget } from '../examples/stable-target/actor'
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
	}).extend(withStableTarget)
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
			await I.click(messages)
			toast.hidden = true
			target.style.left = '20px'
		}),
	).rejects.toThrow(
		/button "New messages" missed at \(100, 40\)\nFirst miss at frame 1 .*button "Close confirmation"/,
	)
	expect(clicked).toHaveBeenCalledOnce()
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
