import { expect, test } from 'vitest'

import { createActor, type StoryContext } from '../src/index'

test('init drops soft failures that the previous story never reported', async () => {
	const I = createActor()
	I.init({} as StoryContext)
	await I.hopeThat(() => {
		throw new Error('story A')
	})
	I.init({} as StoryContext)
	expect(() => I.hopeThat.noErrors()).not.toThrow()

	await I.hopeThat(() => {
		throw new Error('story B')
	})
	expect(() => I.hopeThat.noErrors()).toThrow('1) story B')
})

// Seen in: https://github.com/storybookjs/storybook/blob/next/docs/writing-stories/play-function.mdx
test('a composed play function keeps failures from the same context', async () => {
	const I = createActor()
	const context = {} as StoryContext
	I.init(context)
	await I.hopeThat(() => {
		throw new Error('outer play')
	})
	I.init(context)
	expect(() => I.hopeThat.noErrors()).toThrow('1) outer play')
})
