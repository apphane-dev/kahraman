import type { ComponentType } from 'react'
import { test } from 'vitest'
import { kit } from './kits/react-aria'
import { controls } from './kits/scenarios'
import { render, renderPage } from './kits/react'
import { role } from '../src/index'

const cases = controls<ComponentType>(kit, { buttonSelect: true })

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/src/fixtures.tsx
test.each(cases)('react-aria %s', async (_, Fixture, check) => {
	await check(render(<Fixture />))
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/src/fixtures.tsx
test('react-aria controls on one page', async () => {
	await renderPage(cases)
})

// Seen in: https://github.com/adobe/react-spectrum/blob/main/packages/react-aria-components/src/Checkbox.tsx
test('keyboard focus and Space operate the checkbox and switch', async () => {
	const I = render(
		<>
			<kit.CheckboxFixture />
			<kit.SwitchFixture />
		</>,
	)
	async function toggle(field: ReturnType<typeof role>) {
		await I.tab()
		await I.seeFocused(field)
		await I.press(' ')
		await I.seeChecked(field)
		await I.press(' ')
		await I.dontSeeChecked(field)
	}
	await toggle(role('checkbox', 'Remember me'))
	await toggle(role('switch', 'Notifications'))
})

// Seen in: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
test('only the active React Aria panel is accessible', async () => {
	const I = render(<kit.TabsFixture />)
	await I.see(role('tabpanel', 'Profile').wait())
	await I.dontSee(role('tabpanel', 'Billing'))
	await I.click(role('tab', 'Billing'))
	await I.dontSee(role('tabpanel', 'Profile'))
	await I.see(role('tabpanel', 'Billing'))
})
