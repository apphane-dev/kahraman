import PrimeVue from 'primevue/config'
import { createApp, h, type Component } from 'vue'
import { test } from 'vitest'
import { kit } from './kits/primevue'
import { controls, runPage } from './kits/scenarios'
import { mount } from './ui'

function render(components: Component[]) {
	return mount((canvas) => {
		const app = createApp(() =>
			h(
				'main',
				components.map((component) => h(component)),
			),
		)
		app.use(PrimeVue).mount(canvas)
		return () => app.unmount()
	})
}

// Menu puts role="menuitem" on the list item and handles clicks on its child.
const cases = controls<Component>(kit, { menuItemLabel: true })

// Seen in: https://github.com/primefaces/primevue/tree/4.5.5/packages/primevue/src
test.each(cases)('PrimeVue %s', async (_, fixture, check) => {
	await check(render([fixture]))
})

// Seen in: https://github.com/primefaces/primevue/tree/4.5.5/packages/primevue/src
test('PrimeVue controls on one page', async () => {
	const I = render(cases.map(([, fixture]) => fixture))
	await runPage(I, cases)
})
