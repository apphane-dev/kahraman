import { expect, test } from 'vitest'
import actor from './actor.browser.ts?raw'
import react from './react.browser.tsx?raw'
import vuetify from './vuetify.browser.ts?raw'
import webAwesome from './web-awesome.browser.ts?raw'

// Every actor behavior test names where that behavior happens: a spec, or a
// library, product, or test tool's source. A scenario that only a reviewer
// imagined, such as "a select adds its options on focus", has no such link,
// so its test and the code it would justify stay out.
const source = /^\/\/ Seen in: https:\/\/\S+$/
// The line that opens test(…), it.only(…) or test.each(…), at any indentation.
// Arguments may wrap onto later lines, so they are not parsed.
const declaration = /^(?:test|it)(?:\.\w+)*\(/

test.each(Object.entries({ actor, react, vuetify, webAwesome }))(
	'%s browser tests link the source of each behavior',
	(_, browserTests) => {
		const lines = browserTests.split('\n').map((line) => line.trim())
		const tests = lines.flatMap((line, index) =>
			declaration.test(line)
				? [{ at: `line ${index + 1}: ${line}`, sourced: source.test(lines[index - 1] ?? '') }]
				: [],
		)
		expect(tests.length).toBeGreaterThan(0)
		expect(
			tests.filter((t) => !t.sourced).map((t) => t.at),
			'Put "// Seen in: https://…" right above each test, linking a spec or real source code',
		).toEqual([])
	},
)
