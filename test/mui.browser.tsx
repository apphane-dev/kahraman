import type { ComponentType } from 'react'
import { expect, test } from 'vitest'
import { kit } from './kits/mui'
import { controls } from './kits/scenarios'
import { render, renderPage } from './kits/react'
import { role } from '../src/index'

const cases = controls<ComponentType>(kit)

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/mui/src/fixtures.tsx
test.each(cases)('mui %s', async (_, Fixture, check) => {
	await check(render(<Fixture />))
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/mui/src/fixtures.tsx
test('mui controls on one page', async () => {
	await renderPage(cases)
})

// Seen in: https://html.spec.whatwg.org/multipage/form-elements.html#the-select-element
test('MUI changes a scoped native selection once', async () => {
	const I = render(
		<section aria-label="Order">
			<kit.NativeSelectFixture />
		</section>,
	)
	await I.within(role('region', 'Order'), async () => {
		const size = role('combobox', 'Size')
		await I.seeInField(size, 'Small')
		const changes: string[] = []
		const select = await I.see(size)
		select.addEventListener('change', () => changes.push((select as HTMLSelectElement).value))
		await I.selectOption(size, 'Large')
		await I.seeInField(size, 'Large')
		expect(changes).toEqual(['Large'])
	})
})
