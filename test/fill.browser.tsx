import { test } from 'vitest'
import { renderContext, actor } from './kits/react'
import { role, text } from '../src/index'
import { useState } from 'react'
import { configure, expect, getConfig } from 'storybook/test'

const Fields = ({ preventEnter = false }: { preventEnter?: boolean }) => {
	const [enters, setEnters] = useState(0)
	return (
		<>
			<label>
				Literal input <input defaultValue="replace me" />
			</label>
			<label>
				Notes{' '}
				<textarea
					defaultValue="replace me"
					onKeyDown={(event) => {
						if (event.key === 'Enter') {
							setEnters((n) => n + 1)
							if (preventEnter) {
								event.preventDefault()
							}
						}
					}}
				/>
			</label>
			<p>Enter events {enters}</p>
			<button>After fields</button>
		</>
	)
}

const literal = '{"name":"Ada"} [Enter] {Tab} [[nested]] {{braces}}'

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/fill.stories.tsx
test.each(['Literal input', 'Notes'])(
	'fill enters braces and brackets literally in %s',
	async (label) => {
		const context = renderContext(<Fields />)
		const I = actor(context)
		const field = role('textbox', label)
		await I.fill(field, literal)
		await I.seeInField(field, literal)
		await I.clear(field)
		await I.seeInField(field, '')
	},
)
// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/fill.stories.tsx
test.each(['Literal input', 'Notes'])('fill with empty text clears %s', async (label) => {
	const context = renderContext(<Fields />)
	const I = actor(context)
	const field = role('textbox', label)
	const element = await I.see(field)
	await I.fill(field, '')
	await I.seeInField(field, '')
	await I.fill(field, '')
	await I.seeInField(field, '')
	await expect(element).not.toHaveFocus()
})
// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/fill.stories.tsx
test('textarea LF, CRLF and CR each produce one real Enter', async () => {
	const context = renderContext(<Fields />)
	const I = actor(context)
	const field = role('textbox', 'Notes')
	for (const value of ['first\nsecond', 'first\r\nsecond', 'first\rsecond']) {
		// oxlint-disable-next-line no-await-in-loop
		await I.fill(field, value)
		// oxlint-disable-next-line no-await-in-loop
		await I.seeInField(field, 'first\nsecond')
	}
	await I.see(text('Enter events 3'))
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/fill.stories.tsx
test('fill cannot bypass a textarea handler that prevents Enter', async () => {
	const context = renderContext(<Fields preventEnter />)
	const I = actor(context)
	const field = role('textbox', 'Notes')
	const timeout = getConfig().asyncUtilTimeout
	configure({ asyncUtilTimeout: 100 })
	try {
		await expect(I.fill(field, 'first\nsecond')).rejects.toThrow()
		await I.seeInField(field, 'firstsecond')
		await I.see(text('Enter events 1'))
	} finally {
		configure({ asyncUtilTimeout: timeout })
	}
})
