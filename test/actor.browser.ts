import { configure, getConfig, userEvent } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { createActor, role, text, type ActorOptions } from '../src/index'
import { configureDiagnostics } from '../src/preview'

const canvasElement = document.createElement('div')
const mount = (html: string, options: ActorOptions = {}) => {
	canvasElement.innerHTML = html
	document.body.append(canvasElement)
	const I = createActor(options)
	I.init({ canvasElement, userEvent: userEvent.setup() })
	return I
}

afterEach(() => {
	canvasElement.onchange = null
	canvasElement.remove()
})

const country = role('combobox', 'Country')
const select =
	'<select aria-label="Country"><option>Choose</option><option value="pt">Portugal</option></select>'

// Seen in: https://html.spec.whatwg.org/multipage/form-elements.html#the-select-element
test('picks the accessible name in the right select and fires change once', async () => {
	const I = mount(select + select.replace('Country', 'Origin'))
	const changed = vi.fn()
	canvasElement.onchange = changed
	await I.selectOption(country, /^Portugal$/)
	expect(changed).toHaveBeenCalledTimes(1)
	expect(await I.grabValueFrom(country)).toBe('pt')
	expect(await I.grabValueFrom(role('combobox', 'Origin'))).toBe('Choose')
})

// Seen in: https://github.com/django/django/blob/976cd713ffcff77d5b51a445c52d17818ff56b6e/django/contrib/admin/static/admin/js/admin/RelatedObjectLookups.js#L160-L170
test('waits for choices that load into the select', async () => {
	const I = mount('<select aria-label="Country"><option>Choose</option></select>')
	const field = canvasElement.querySelector('select')!
	setTimeout(() => field.add(new Option('Portugal', 'pt')), 30)
	await I.selectOption(country, 'Portugal')
	expect(field.value).toBe('pt')
})

// Seen in: https://github.com/JedWatson/react-select/blob/4b6948078684bee394e09dd8e7cdc2d7f89e0fad/packages/react-select/src/useAsync.ts#L166
test('waits for a custom listbox after one click', async () => {
	const I = mount('<button role="combobox" aria-label="Country">Country</button>')
	const trigger = await I.see(country)
	const choose = vi.fn()
	trigger.onclick = () => {
		setTimeout(() => {
			const option = document.createElement('button')
			option.role = 'option'
			option.textContent = 'Portugal'
			option.onclick = choose
			canvasElement.append(option)
		}, 30)
	}
	await I.selectOption(country, 'Portugal')
	expect(choose).toHaveBeenCalledTimes(1)
})

// Seen in: https://github.com/microsoft/playwright/blob/bc164873ac80976fdef1f27fa9ca05a376ab712b/packages/injected/src/injectedScript.ts#L886-L887
test.each([
	['select', '<fieldset disabled>' + select + '</fieldset>'],
	[
		'option',
		'<select aria-label="Country"><option>Choose</option><optgroup label="Europe" disabled><option value="pt">Portugal</option></optgroup></select>',
	],
])('reports a disabled %s without selecting it', async (_, html) => {
	const I = mount(html)
	await expect(I.selectOption(country, 'Portugal')).rejects.toThrow('Expected an enabled select')
	expect(await I.grabValueFrom(country)).toBe('Choose')
})

// Seen in: https://github.com/microsoft/playwright/blob/bc164873ac80976fdef1f27fa9ca05a376ab712b/packages/injected/src/injectedScript.ts#L896-L897
test('reports a missing native option without selecting another value', async () => {
	const I = mount(select, { optionTimeout: 25 })
	await expect(I.selectOption(country, 'Spain')).rejects.toThrow('Unable to find')
	expect(await I.grabValueFrom(country)).toBe('Choose')
})

// Seen in: https://html.spec.whatwg.org/multipage/form-elements.html#concept-textarea-api-value
test('fills literal multiline text, tabs out and clears a textarea', async () => {
	const I = mount('<textarea aria-label="Notes">replace me</textarea><button>Next</button>')
	const notes = role('textbox', 'Notes')
	await I.fill(notes, '{Tab}[x]\r\nnext')
	expect(await I.grabValueFrom(notes)).toBe('{Tab}[x]\nnext')
	expect(document.activeElement).toBe(await I.see(role('button', 'Next')))
	await I.clear(notes)
	expect(await I.grabValueFrom(notes)).toBe('')
})

// Seen in: https://github.com/testing-library/user-event/blob/166517a3d457b9e5a2a348aaf258e7f290fd4c8b/src/utils/keyDef/readNextDescriptor.ts#L1-L4
test('fills an input with literal keys and clears it on empty text', async () => {
	const I = mount('<input aria-label="Name" value="replace me">')
	const name = role('textbox', 'Name')
	await I.fill(name, '{Enter}[Ada]')
	expect(await I.grabValueFrom(name)).toBe('{Enter}[Ada]')
	await I.fill(name, '')
	expect(await I.grabValueFrom(name)).toBe('')
})

// Seen in: https://github.com/w3c/aria-practices/blob/cd214bd34a458293874367971d546c7c08c0e5d7/content/patterns/combobox/examples/js/combobox-autocomplete.js#L516-L522
test('fill clicks the field once', async () => {
	const I = mount('<input aria-label="Fruit">')
	const clicked = vi.fn()
	canvasElement.querySelector('input')!.onclick = clicked
	await I.fill(role('textbox', 'Fruit'), 'Apple')
	expect(clicked).toHaveBeenCalledTimes(1)
})

// Seen in: https://github.com/w3c/aria-practices/blob/cd214bd34a458293874367971d546c7c08c0e5d7/content/patterns/combobox/examples/js/combobox-autocomplete.js#L532
test.each(['Apple', ''])('fill(%j) keeps focus with tab: false', async (value) => {
	const I = mount('<input aria-label="Fruit" value="Pear"><button>Next</button>')
	const fruit = role('textbox', 'Fruit')
	await I.fill(fruit, value, { tab: false })
	await I.seeInField(fruit, value)
	expect(document.activeElement).toBe(await I.see(fruit))
})

// Seen in: https://github.com/microsoft/playwright/blob/bc164873ac80976fdef1f27fa9ca05a376ab712b/packages/playwright-core/src/server/dom.ts#L360-L365
test('waits for the target to appear and clicks once', async () => {
	const I = mount('<button hidden>Save</button>')
	const save = canvasElement.querySelector('button')!
	const clicked = vi.fn()
	save.onclick = clicked
	setTimeout(() => {
		save.hidden = false
	}, 25)
	await I.click(role('button', 'Save'))
	expect(clicked).toHaveBeenCalledTimes(1)
})

// Seen in: https://github.com/radix-ui/primitives/blob/a307688115e80c4a8177c70ea15a5172fbffdbc5/packages/react/tooltip/src/tooltip.tsx#L354
test('hover moves the pointer over the target without a click', async () => {
	const I = mount('<button>Help</button>')
	const help = canvasElement.querySelector('button')!
	const moved = vi.fn()
	const clicked = vi.fn()
	help.onpointermove = moved
	help.onclick = clicked
	await I.hover(role('button', 'Help'))
	expect(moved).toHaveBeenCalled()
	expect(clicked).not.toHaveBeenCalled()
})

// Seen in: https://github.com/tastejs/todomvc/blob/ff43b02e59dfa604386bb382034b2cd07c2bcd8a/examples/react/src/todo/components/item.jsx#L43
test('doubleClick fires one dblclick', async () => {
	const I = mount('<label>Buy milk</label>')
	const edited = vi.fn()
	canvasElement.querySelector('label')!.ondblclick = edited
	await I.doubleClick(text('Buy milk'))
	expect(edited).toHaveBeenCalledTimes(1)
})

// Seen in: https://github.com/radix-ui/primitives/blob/fd4aefc097cf1b2194cbe5743cd7f73a0560cd45/packages/react/select/src/select.tsx#L378
test('only selects inside the controlled popup', async () => {
	const I = mount(`<button role="combobox" aria-label="Country" aria-controls="choices"></button>
		<button role="option">Portugal</button>
		<div id="choices" role="listbox"><button role="option">Portugal</button></div>`)
	const clicked = vi.fn()
	canvasElement.querySelector<HTMLElement>('#choices')!.onclick = clicked
	await I.selectOption(country, 'Portugal')
	expect(clicked).toHaveBeenCalledTimes(1)
})

// Seen in: https://www.w3.org/TR/wai-aria-1.2/#aria-controls
test('searches every popup that aria-controls names', async () => {
	const I =
		mount(`<button role="combobox" aria-label="Country" aria-controls="help choices"></button>
		<button role="option">Portugal</button>
		<div id="help" role="status">Pick a country</div>
		<div id="choices" role="listbox"><button role="option">Portugal</button></div>`)
	const clicked = vi.fn()
	canvasElement.querySelector<HTMLElement>('#choices')!.onclick = clicked
	await I.selectOption(country, 'Portugal')
	expect(clicked).toHaveBeenCalledTimes(1)
})

// Seen in: https://github.com/mui/material-ui/blob/d217bc12804529f21507ff2b24974f59ae123f18/packages/mui-material/src/Modal/ModalManager.ts#L120
test('selects from a modal popup that hides its trigger', async () => {
	const I =
		mount(`<div><button role="combobox" aria-label="Country" aria-controls="choices"></button>
		<button role="option">Portugal</button></div>
		<div id="choices" role="listbox" hidden><button role="option">Portugal</button></div>`)
	const page = canvasElement.querySelector('div')!
	const popup = canvasElement.querySelector<HTMLElement>('#choices')!
	const clicked = vi.fn()
	popup.onclick = clicked
	page.onclick = () => {
		page.ariaHidden = 'true'
		popup.hidden = false
	}
	await I.selectOption(country, 'Portugal')
	expect(clicked).toHaveBeenCalledTimes(1)
})

// Seen in: https://github.com/radix-ui/primitives/blob/fd4aefc097cf1b2194cbe5743cd7f73a0560cd45/packages/react/portal/src/portal.tsx#L42-L49
test('waits for the controlled popup instead of using another listbox', async () => {
	const I = mount(`<button role="combobox" aria-label="Country" aria-controls="choices"></button>
		<div role="listbox"><button role="option">Portugal</button></div>`)
	const wrong = vi.fn()
	const right = vi.fn()
	canvasElement.querySelector<HTMLElement>('[role=listbox]')!.onclick = wrong
	canvasElement.querySelector<HTMLElement>('[role=combobox]')!.onclick = () => {
		setTimeout(() => {
			const popup = document.createElement('div')
			popup.id = 'choices'
			popup.innerHTML = '<button role="option">Portugal</button>'
			popup.onclick = right
			canvasElement.append(popup)
		}, 30)
	}
	await I.selectOption(country, 'Portugal')
	expect(right).toHaveBeenCalledTimes(1)
	expect(wrong).not.toHaveBeenCalled()
})

// Seen in: https://github.com/radix-ui/primitives/blob/fd4aefc097cf1b2194cbe5743cd7f73a0560cd45/packages/react/select/src/select.tsx#L475
test('clicks the parent when the browser hit test reaches it', async () => {
	const I = mount('<label><span style="pointer-events:none" role="button">Open</span></label>')
	const clicked = vi.fn()
	canvasElement.querySelector('label')!.onclick = clicked
	await I.click(role('button', 'Open'))
	expect(clicked).toHaveBeenCalledTimes(1)
})

// Seen in: https://github.com/vuetifyjs/vuetify/blob/a0decb7541c7223d28e3acc33b67908f16a948e4/packages/vuetify/src/components/transitions/dialog-transition.tsx#L31-L75
test('waits until an opening dialog accepts clicks', async () => {
	const I = mount('<div role="dialog" style="pointer-events:none"><button>Close</button></div>')
	const dialog = canvasElement.querySelector<HTMLElement>('[role=dialog]')!
	const clicked = vi.fn()
	dialog.onclick = clicked
	setTimeout(() => dialog.style.removeProperty('pointer-events'), 30)
	await I.click(role('button', 'Close'))
	expect(clicked).toHaveBeenCalledTimes(1)
})

// Seen in: https://github.com/radix-ui/primitives/blob/fd4aefc097cf1b2194cbe5743cd7f73a0560cd45/packages/react/portal/src/portal.tsx#L47
test('finds portals by default and respects explicit scopes', async () => {
	const I = mount('<div role="group"><div class="sb-wrapper">Saved</div></div>')
	const portal = document.createElement('div')
	portal.role = 'dialog'
	portal.textContent = 'Saved'
	document.body.append(portal)
	try {
		expect(await I.see(text('Saved'))).toBe(portal)
		await I.dontSee(role('dialog').within(canvasElement))
		await I.within(role('group'), async () => {
			await I.dontSee(role('dialog'))
			expect(await I.see(role('dialog').within(document.body))).toBe(portal)
		})
	} finally {
		portal.remove()
	}
})

// Seen in: https://github.com/radix-ui/primitives/blob/fd4aefc097cf1b2194cbe5743cd7f73a0560cd45/packages/react/focus-scope/src/focus-scope.tsx#L204-L215
test('seeFocused waits for focus to arrive', async () => {
	const I = mount('<button>Open</button><button>Save</button>')
	setTimeout(() => canvasElement.querySelectorAll('button')[1]!.focus(), 25)
	await I.seeFocused(role('button', 'Save'))
})

// Seen in: https://html.spec.whatwg.org/multipage/interaction.html#focused-area-of-the-document
test('seeFocused fails while another element has focus', async () => {
	const I = mount('<button>Open</button><button>Save</button>')
	canvasElement.querySelector('button')!.focus()
	await expect(I.seeFocused(role('button', 'Save'))).rejects.toThrow(/toHaveFocus/)
})

// Seen in: https://html.spec.whatwg.org/multipage/interaction.html#dom-focus
test('focus moves focus to the target', async () => {
	const I = mount('<button>Open</button><button>Save</button>')
	await I.focus(role('button', 'Save'))
	expect(document.activeElement).toBe(canvasElement.querySelectorAll('button')[1])
})

// Seen in: https://html.spec.whatwg.org/multipage/interaction.html#focusable-area
test('focus fails on an element that cannot take focus', async () => {
	const I = mount('<div role="note">Saved</div>')
	await expect(I.focus(role('note'))).rejects.toThrow(/toHaveFocus/)
})

// Seen in: https://html.spec.whatwg.org/multipage/interaction.html#sequential-focus-navigation
test('tab moves focus forward and back', async () => {
	const I = mount('<button>Open</button><button>Save</button>')
	await I.focus(role('button', 'Open'))
	await I.tab()
	await I.seeFocused(role('button', 'Save'))
	await I.tab({ shift: true })
	await I.seeFocused(role('button', 'Open'))
})

// Seen in: https://github.com/testing-library/testing-library-docs/blob/1f73e6ed196041116d5b924a375651c3c0344c5f/docs/dom-testing-library/api-configuration.mdx?plain=1#L168
test('waits for the target with a custom element error', async () => {
	const { getElementError } = getConfig()
	configureDiagnostics({ getElementError: (message) => new Error(`Custom: ${message}`) })
	try {
		const I = mount('<button hidden>Save</button><button>Twin</button><button>Twin</button>')
		setTimeout(() => {
			canvasElement.querySelector('button')!.hidden = false
		}, 25)
		await I.click(role('button', 'Save'))
		await I.seeNumberOfElements(role('dialog').all(), 0)
		await expect(I.click(role('button', 'Twin'))).rejects.toThrow('Custom: Found multiple')
	} finally {
		configure({ getElementError })
	}
})

// Seen in: https://github.com/testing-library/testing-library-docs/blob/1f73e6ed196041116d5b924a375651c3c0344c5f/docs/dom-testing-library/api-configuration.mdx?plain=1#L168
test('an ambiguous match is not absent when a handler reuses its error', async () => {
	const { getElementError } = getConfig()
	const error = new Error('Custom')
	configureDiagnostics({ getElementError: () => error })
	try {
		const I = mount('<button>Twin</button><button>Twin</button>')
		await I.seeNumberOfElements(role('dialog').all(), 0)
		await expect(I.seeNumberOfElements(role('button', 'Twin'), 0)).rejects.toThrow('Custom')
	} finally {
		configure({ getElementError })
	}
})

// Seen in: https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#timers
test('looks once more when a long task outlasts the action wait', async () => {
	const I = mount('<p>Loading</p>', { actionTimeout: 100 })
	const clicked = vi.fn()
	setTimeout(() => {
		const button = document.createElement('button')
		button.textContent = 'Add'
		button.onclick = clicked
		canvasElement.append(button)
		// Block the main thread past the deadline, as a heavy render does.
		const end = Date.now() + 300
		while (Date.now() < end) {}
	}, 20)
	await I.click(role('button', 'Add'))
	expect(clicked).toHaveBeenCalledTimes(1)
})
