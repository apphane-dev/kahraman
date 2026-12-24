import type { ComponentType } from 'react'
import { test } from 'vitest'
import { kit } from './kits/shadcn'
import { controls } from './kits/scenarios'
import { render, renderPage } from './kits/react'

const cases = controls<ComponentType>(kit)

// Seen in: https://github.com/shadcn-ui/ui/tree/481d523374745e77d0cf9c53a4115ab5dd7c8481/apps/v4/registry/new-york-v4/ui
test.each(cases)('shadcn %s', async (_, Fixture, check) => {
	await check(render(<Fixture />))
})

// Seen in: https://github.com/shadcn-ui/ui/tree/481d523374745e77d0cf9c53a4115ab5dd7c8481/apps/v4/registry/new-york-v4/ui
test('shadcn controls on one page', async () => {
	await renderPage(cases)
})
