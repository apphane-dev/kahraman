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
