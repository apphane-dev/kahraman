import type { ComponentType } from 'react'
import { test } from 'vitest'
import { kit } from './kits/shadcn'
import { controls } from './kits/scenarios'
import { render, renderPage } from './kits/react'

const cases = controls<ComponentType>(kit)

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/shadcn/src/fixtures.tsx
test.each(cases)('shadcn %s', async (_, Fixture, check) => {
	await check(render(<Fixture />))
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/shadcn/src/fixtures.tsx
test('shadcn controls on one page', async () => {
	await renderPage(cases)
})
