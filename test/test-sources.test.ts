import { expect, test } from 'vitest'
import browserTests from './actor.browser.ts?raw'

// Every actor behavior test names where that behavior happens: a spec, or a
// library, product, or test tool's source. A scenario that only a reviewer
// imagined, such as "a select adds its options on focus", has no such link,
// so its test and the code it would justify stay out.
const source = /^\/\/ Seen in: https:\/\/\S+$/
// test(…), it.only(…), test.each([…])(…), with any quote and indentation.
const declaration = /^(?:test|it)\b[\w.]*(?:\(.*\))?\(\s*(['"`])(.+?)\1/

test('every actor browser test links the source of its behavior', () => {
	const lines = browserTests.split('\n').map((line) => line.trim())
	const tests = lines.flatMap((line, index) => {
		const name = declaration.exec(line)?.[2]
		return name === undefined ? [] : [{ name, sourced: source.test(lines[index - 1] ?? '') }]
	})
	expect(tests.length).toBeGreaterThan(0)
	expect(
		tests.filter((t) => !t.sourced).map((t) => t.name),
		'Put "// Seen in: https://…" right above each test, linking a spec or real source code',
	).toEqual([])
})
