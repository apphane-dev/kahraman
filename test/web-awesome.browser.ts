import { expect, test } from 'vitest'
import * as kit from './kits/web-awesome'
import { scenarios, runPage } from './kits/scenarios'
import '@awesome.me/webawesome/dist/styles/webawesome.css'
import '@awesome.me/webawesome/dist/components/button/button.js'
import '@awesome.me/webawesome/dist/components/checkbox/checkbox.js'
import '@awesome.me/webawesome/dist/components/dialog/dialog.js'
import '@awesome.me/webawesome/dist/components/dropdown/dropdown.js'
import '@awesome.me/webawesome/dist/components/dropdown-item/dropdown-item.js'
import '@awesome.me/webawesome/dist/components/input/input.js'
import '@awesome.me/webawesome/dist/components/option/option.js'
import '@awesome.me/webawesome/dist/components/select/select.js'
import '@awesome.me/webawesome/dist/components/switch/switch.js'
import '@awesome.me/webawesome/dist/components/tab/tab.js'
import '@awesome.me/webawesome/dist/components/tab-group/tab-group.js'
import '@awesome.me/webawesome/dist/components/tab-panel/tab-panel.js'
import '@awesome.me/webawesome/dist/components/textarea/textarea.js'
import '@awesome.me/webawesome/dist/components/toast/toast.js'
import '@awesome.me/webawesome/dist/components/toast-item/toast-item.js'
import { render as renderLit, type TemplateResult } from 'lit'
import { mount } from './ui'
import { userEvent } from 'storybook/test'
import { role, text } from '../src/index'

function render(fixture: () => TemplateResult) {
	return mount((canvas) => {
		renderLit(fixture(), canvas)
		return () => renderLit(null, canvas)
	})
}

const cases = [
	['native-select', kit.NativeSelectFixture, scenarios['native-select']],
	['tabs', kit.TabsFixture, scenarios['tabs']],
] as const

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/web-awesome/src/fixtures.ts
test.each(cases)('web-awesome %s', async (_, Fixture, check) => {
	await check(render(Fixture))
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/web-awesome/src/fixtures.ts
test('web-awesome controls on one page', async () => {
	const I = render(kit.PageFixture)
	await runPage(I, cases)
	for (const [kind, name] of shadowControls) {
		// oxlint-disable-next-line no-await-in-loop
		await I.dontSee(role(kind, name))
	}
})

const shadowControls = [
	['button', 'Save', kit.ButtonFixture, 'wa-button'],
	['button', 'Delete', kit.ButtonDisabledFixture, 'wa-button'],
	['textbox', 'Email', kit.TextboxFixture, 'wa-input'],
	['textbox', 'Comment', kit.TextareaFixture, 'wa-textarea'],
	['checkbox', 'Remember me', kit.CheckboxFixture, 'wa-checkbox'],
	['switch', 'Notifications', kit.SwitchFixture, 'wa-switch'],
	['combobox', 'Country', kit.ComboboxFixture, 'wa-select'],
	['button', 'Delete account', kit.DialogFixture, 'wa-button'],
	['button', 'Actions', kit.MenuFixture, 'wa-button'],
	['button', 'Sync', kit.StatusFixture, 'wa-button'],
] as const

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/web-awesome/src/manifest.ts
test.each(shadowControls)(
	'document queries stop at the shadow root for %s "%s"',
	async (kind, name, fixture, tag) => {
		const I = render(fixture)
		const host = document.querySelector(tag)
		await host?.updateComplete
		expect(host?.shadowRoot?.childElementCount).toBeGreaterThan(0)
		await I.dontSee(role(kind, name))
	},
)

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/web-awesome/regressions/shadow-dom.stories.ts
test('the button in the shadow root changes the page when clicked', async () => {
	const I = render(kit.ButtonFixture)
	const host = document.querySelector('wa-button')
	await host?.updateComplete
	const inner = host?.shadowRoot?.querySelector('button')
	if (!inner) {
		throw new Error('Missing button inside wa-button')
	}
	await I.dontSee(text('Saved'))
	await userEvent.setup().click(inner)
	await I.see(text('Saved'))
})
