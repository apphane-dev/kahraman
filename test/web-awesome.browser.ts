import '@awesome.me/webawesome/dist/styles/webawesome.css'
import '@awesome.me/webawesome/dist/components/tab/tab.js'
import '@awesome.me/webawesome/dist/components/tab-group/tab-group.js'
import '@awesome.me/webawesome/dist/components/tab-panel/tab-panel.js'
import { test } from 'vitest'
import { role } from '../src/index'
import { mount } from './ui'

// Seen in: https://github.com/shoelace-style/webawesome/blob/next/packages/webawesome/src/components/tab-group/tab-group.ts
test('Web Awesome switches the active tab and exposes its panel', async () => {
	const I = mount((canvas) => {
		canvas.innerHTML = `<wa-tab-group>
 <wa-tab panel="profile">Profile</wa-tab><wa-tab panel="billing">Billing</wa-tab>
 <wa-tab-panel name="profile">Profile details</wa-tab-panel>
 <wa-tab-panel name="billing">Billing details</wa-tab-panel>
 </wa-tab-group>`
		return () => canvas.replaceChildren()
	})
	const tab = role('tab', 'Billing')
	await I.click(tab)
	await I.seeAttribute(tab, 'aria-selected', 'true')
	await I.see(role('tabpanel', 'Billing'))
})
