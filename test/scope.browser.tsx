import { test } from 'vitest'
import { renderContext, actor } from './kits/react'
import { type StoryContext, button, role, text } from '../src/index'
import { contract } from './kits/contract'
import { useEffect, useState } from 'react'
import { expect } from 'storybook/test'
import { kit } from './kits/react-aria'

const { ButtonFixture, ComboboxFixture, DialogFixture } = kit

// Storybook's hidden args-table placeholder also contains "Name".
const DelayedName = () => {
	const [shown, setShown] = useState(false)
	useEffect(() => {
		const timer = setTimeout(() => setShown(true), 100)
		return () => clearTimeout(timer)
	}, [])
	return (
		<>
			<div className="sb-wrapper" hidden>
				<p>Name</p>
				<p>No Preview</p>
			</div>
			{shown && <p>Name</p>}
		</>
	)
}

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/scope.stories.tsx
test('text skips hidden Storybook wrappers', async () => {
	const context = renderContext(<DelayedName />)
	const I = actor(context)
	const ghost = document.createElement('div')
	ghost.className = 'sb-wrapper'
	ghost.hidden = true
	ghost.textContent = 'Ghost'
	document.body.append(ghost)
	try {
		await I.dontSee(text('No Preview'))
		await I.dontSee(text('Ghost'))
	} finally {
		ghost.remove()
	}
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/scope.stories.tsx
test('waiting text resolves to the story, not the chrome', async () => {
	const context = renderContext(<DelayedName />)
	const I = actor(context)
	const name = await I.see(text('Name').wait())
	await I.seeNumberOfElements(text('Name').all().wait(), 1)
	if (!context.canvasElement.contains(name)) {
		throw new Error('text("Name").wait() resolved outside the canvas')
	}
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/scope.stories.tsx
test('a user ignore replaces the chrome exclusion', async () => {
	const context = renderContext(<DelayedName />)
	const I = actor(context)
	await I.see(text('No Preview').options({ ignore: false }))
	await I.see(text('No Preview').options({ ignore: 'script' }))
})

const ScopedSelect = () => (
	<>
		<div role="group" aria-label="Shipping">
			<ComboboxFixture />
		</div>
		<button type="button">Outside</button>
	</>
)

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/scope.stories.tsx
test('selectOption inside within finds portalled options', async () => {
	const context = renderContext(<ScopedSelect />)
	const I = actor(context)
	const c = contract.combobox
	await I.within(role('group', 'Shipping'), async () => {
		await I.selectOption(button(new RegExp(c.label)), c.choice)
	})
	await I.see(text(c.choice).within(button(new RegExp(c.label))))
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/scope.stories.tsx
test('within restores the scope after its callback throws', async () => {
	const context = renderContext(<ScopedSelect />)
	const I = actor(context)
	await I.tryTo(() =>
		I.within(role('group', 'Shipping'), async () => {
			throw new Error('inside')
		}),
	)
	await I.see(button('Outside'))
})

const ScopedDialog = () => (
	<div role="group" aria-label="Form">
		<DialogFixture />
	</div>
)

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/scope.stories.tsx
test('explicit body scope escapes within to find a portalled dialog', async () => {
	const context = renderContext(<ScopedDialog />)
	const I = actor(context)
	const c = contract.dialog
	const body = context.canvasElement.ownerDocument.body
	await I.within(role('group', 'Form'), async () => {
		await I.click(button(c.trigger))
		// An unscoped lookup stays inside Form.
		await I.dontSee(role('dialog'))
		// The canvas also excludes the portalled dialog.
		await I.dontSee(role('dialog').within(context.canvasElement))
		const dialog = await I.see(role('dialog').within(body))
		await expect(context.canvasElement).not.toContainElement(dialog)
		// An explicit scope on one locator must not replace the actor scope.
		await I.dontSee(role('dialog'))
		await I.click(button(c.close).within(dialog))
		await I.waitExit(role('dialog').within(body))
		await I.see(button(c.trigger))
	})
})

// A docs page renders every story into one document. A sibling story's root
// outside this canvas stands in for that.
const withSiblingStory = async (context: StoryContext, run: () => Promise<void>) => {
	const doc = context.canvasElement.ownerDocument
	const sibling = doc.createElement('div')
	sibling.innerHTML = `<button type="button">${contract.button.name}</button>`
	doc.body.append(sibling)
	try {
		await run()
	} finally {
		sibling.remove()
	}
}

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/scope.stories.tsx
test('a sibling story makes a default query ambiguous', async () => {
	const context = renderContext(<ButtonFixture />)
	const I = actor(context)
	await withSiblingStory(context, async () => {
		await expect(I.click(button(contract.button.name))).rejects.toThrow(
			'Found multiple elements with the role "button"',
		)
	})
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/scope.stories.tsx
test('within(canvasElement) keeps a query in its own story', async () => {
	const context = renderContext(<ButtonFixture />)
	const I = actor(context)
	await withSiblingStory(context, async () => {
		await I.click(button(contract.button.name).within(context.canvasElement))
		await I.see(text(contract.button.outcome))
	})
})
