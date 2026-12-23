import { test } from 'vitest'
import { createApp, h, type Ref } from 'vue'
import { createVuetify } from 'vuetify'
import { VBtn, VDialog } from 'vuetify/components'
import 'vuetify/styles'
import { button, role } from '../src/index'
import { mount } from './ui'

// Seen in: https://github.com/vuetifyjs/vuetify/blob/a0decb7541c7223d28e3acc33b67908f16a948e4/packages/vuetify/src/components/transitions/dialog-transition.ts#L31-L75
test('Vuetify accepts a click as the dialog opens and closes the overlay', async () => {
	const I = mount((canvas) => {
		const app = createApp(() =>
			h(VDialog, null, {
				activator: ({ props }: { props: object }) => h(VBtn, props, () => 'Edit'),
				default: ({ isActive }: { isActive: Ref<boolean> }) => {
					const close = () => {
						isActive.value = false
					}
					return h(VBtn, { onClick: close }, () => 'Cancel')
				},
			}),
		)
		app.use(createVuetify()).mount(canvas)
		return () => app.unmount()
	})
	await I.click(button('Edit'))
	await I.see(role('dialog'))
	await I.click(button('Cancel'))
	await I.waitExit(role('dialog'))
})
