import { MantineProvider } from '@mantine/core'
import '@mantine/core/styles.css'
import type { ComponentType } from 'react'
import { test } from 'vitest'
import { kit } from './kits/mantine'
import { render } from './kits/react'
import { controls, runPage } from './kits/scenarios'

const cases = controls<ComponentType>(kit)

// Seen in: https://github.com/mantinedev/mantine/tree/9.9.1/packages/@mantine/core/src/components
test.each(cases)('Mantine %s', async (_, Fixture, check) => {
	await check(
		render(
			<MantineProvider>
				<Fixture />
			</MantineProvider>,
		),
	)
})

// Seen in: https://github.com/mantinedev/mantine/tree/9.9.1/packages/@mantine/core/src/components
test('Mantine controls on one page', async () => {
	const I = render(
		<MantineProvider>
			{cases.map(([name, Fixture]) => (
				<Fixture key={name} />
			))}
		</MantineProvider>,
	)
	await runPage(I, cases)
})
