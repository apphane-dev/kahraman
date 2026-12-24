import { expect, test } from 'vitest'

import { createActor, type StoryContext } from '../src/index'

test('a page-actor call that is still running is not shown as passed', async () => {
	const userEvent = {
		keyboard: async (key: string) => {
			if (key === '{Escape}') {
				throw new Error('no keyboard')
			}
		},
	}
	const I = createActor().extend((base) => ({
		close: async () => {
			await base.press('{Tab}')
			await base.press('{Escape}')
		},
	}))
	I.init({ userEvent } as unknown as StoryContext)

	await expect(I.close()).rejects.toThrow(
		[
			'Actor steps (most recent last):',
			'  ▶ I.close()',
			'    ✔ I.press("{Tab}")',
			'    ✖ I.press("{Escape}")',
		].join('\n'),
	)
})
