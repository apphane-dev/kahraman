import type { ComponentType } from 'react'
import { expect, test } from 'vitest'
import { kit } from './kits/ark'
import { controls } from './kits/scenarios'
import { render, renderPage } from './kits/react'
import { button, role } from '../src/index'

const cases = controls<ComponentType>(kit, { checkboxSwitch: true })

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/ark/src/fixtures.tsx
test.each(cases)('ark %s', async (_, Fixture, check) => {
	await check(render(<Fixture />))
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/ark/src/fixtures.tsx
test('ark controls on one page', async () => {
	await renderPage(cases)
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/ark/regressions/focus-visible.stories.tsx
test.each([
	['checkbox', kit.CheckboxFixture],
	['switch', kit.SwitchFixture],
] as const)(
	'Ark UI marks the visible %s when its hidden input gets keyboard focus',
	async (scope, Fixture) => {
		const I = render(<Fixture />)
		await I.tab()
		const control = document.querySelector(`[data-scope="${scope}"][data-part="control"]`)
		expect(control?.hasAttribute('data-focus-visible')).toBe(true)
	},
)

function checkClosed() {
	for (const part of document.querySelectorAll(
		'[data-scope="dialog"]:is([data-part="content"],[data-part="backdrop"])',
	)) {
		expect(part.getClientRects()).toHaveLength(0)
	}
}

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/ark/regressions/dialog-visibility.stories.tsx
test('a closed Ark UI dialog takes up no space', async () => {
	const I = render(<kit.DialogFixture />)
	checkClosed()
	await I.click(button('Delete account'))
	const dialog = await I.see(role('dialog', 'Delete account?'))
	expect(dialog.getBoundingClientRect().width).toBeGreaterThan(0)
	await I.click(button('Cancel'))
	await I.waitExit(role('dialog'))
	checkClosed()
})
