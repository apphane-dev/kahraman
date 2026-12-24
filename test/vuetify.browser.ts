import { test, expect, vi } from 'vitest'
import { kit } from './kits/vuetify'
import { controls, runPage } from './kits/scenarios'
import { createApp, type Component } from 'vue'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import 'vuetify/styles'
import { mount } from './ui'

import { button, role } from '../src/index'
import { waitFor, within } from 'storybook/test'

function render(component: Component) {
	return mount((canvas) => {
		const app = createApp({
			components: { Fixture: component },
			template: '<v-app><v-main><Fixture /></v-main></v-app>',
		})
		app.use(createVuetify({ components, directives })).mount(canvas)
		return () => app.unmount()
	})
}

const cases = controls<Component>(kit, { checkboxSwitch: true })

// Seen in: https://github.com/vuetifyjs/vuetify/blob/a0decb7541c7223d28e3acc33b67908f16a948e4/packages/vuetify/src/components/transitions/dialog-transition.tsx
test.each(cases)('vuetify %s', async (_, Fixture, check) => {
	await check(render(Fixture))
})

// Seen in: https://github.com/vuetifyjs/vuetify/blob/a0decb7541c7223d28e3acc33b67908f16a948e4/packages/vuetify/src/components/transitions/dialog-transition.tsx
test('vuetify controls on one page', async () => {
	const I = render(kit.PageFixture)
	let dialogsAtMenuClick: number | undefined
	const menu = await I.see(button('Actions'))
	menu.addEventListener(
		'click',
		() => {
			dialogsAtMenuClick = document.querySelectorAll('[role="dialog"]').length
		},
		{ once: true },
	)
	await runPage(I, cases)
	expect(dialogsAtMenuClick).toBe(0)
})

// Seen in: https://github.com/vuetifyjs/vuetify/blob/a0decb7541c7223d28e3acc33b67908f16a948e4/packages/vuetify/src/components/transitions/dialog-transition.tsx#L31-L75
test('Cancel waits for the Vuetify enter animation', async () => {
	const I = render(kit.DialogFixture)
	const animate = Element.prototype.animate
	const animations: Animation[] = []
	const spy = vi.spyOn(Element.prototype, 'animate').mockImplementation(function (
		this: Element,
		...args
	) {
		const animation = animate.apply(this, args)
		animation.pause()
		animations.push(animation)
		return animation
	})
	try {
		await I.click(button('Delete account'))
		const cancel = await waitFor(() => {
			const target = within(document.body).getByRole('button', { name: 'Cancel' })
			expect(getComputedStyle(target).pointerEvents).toBe('none')
			expect(animations.length).toBeGreaterThan(0)
			return target
		})
		spy.mockRestore()
		const clicked = vi.fn()
		cancel.addEventListener('click', clicked)
		const pending = I.click(button('Cancel'))
		await new Promise((resolve) => setTimeout(resolve, 100))
		expect(clicked).not.toHaveBeenCalled()
		for (const animation of animations) {
			animation.finish()
		}
		await pending
		expect(clicked).toHaveBeenCalledOnce()
		await I.waitExit(role('dialog'))
	} finally {
		spy.mockRestore()
		for (const animation of animations) {
			animation.cancel()
		}
	}
})

// Seen in: https://github.com/vuetifyjs/vuetify/blob/a0decb7541c7223d28e3acc33b67908f16a948e4/packages/vuetify/src/components/transitions/dialog-transition.tsx#L31-L75
test('Cancel closes the dialog after the transition finishes', async () => {
	const I = render(kit.DialogFixture)
	await I.click(button('Delete account'))
	const cancel = await I.see(button('Cancel').wait())
	await waitFor(() => expect(getComputedStyle(cancel).pointerEvents).not.toBe('none'))
	await I.click(button('Cancel'))
	await I.waitExit(role('dialog'))
})
