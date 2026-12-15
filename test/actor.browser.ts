import { userEvent } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { createActor, role, text, type ActorOptions } from '../src/index'

const canvasElement = document.createElement('div')
const mount = (
	html: string,
	options: ActorOptions = {},
	setup: Parameters<typeof userEvent.setup>[0] = {},
) => {
	canvasElement.innerHTML = html
	document.body.append(canvasElement)
	const I = createActor(options)
	I.init({ canvasElement, userEvent: userEvent.setup(setup) })
	return I
}

afterEach(() => {
	canvasElement.onchange = null
	canvasElement.remove()
})

const country = role('combobox', 'Country')
const select =
	'<select aria-label="Country"><option>Choose</option><option value="pt">Portugal</option></select>'

test('picks the accessible name in the right select and fires change once', async () => {
	const I = mount(select + select.replace('Country', 'Origin'))
	const changed = vi.fn()
	canvasElement.onchange = changed
	await I.selectOption(country, /^Portugal$/)
	expect(changed).toHaveBeenCalledTimes(1)
	expect(await I.grabValueFrom(country)).toBe('pt')
	expect(await I.grabValueFrom(role('combobox', 'Origin'))).toBe('Choose')
})

test.each(['focus', 'click'])('loads native options on %s', async (event) => {
	const I = mount('<select aria-label="Country"><option>Choose</option></select>')
	const field = canvasElement.querySelector('select')!
	field.addEventListener(event, () => field.add(new Option('Portugal', 'pt')), { once: true })
	await I.selectOption(country, 'Portugal')
	expect(field.value).toBe('pt')
})

test('selects an option that focus replaces', async () => {
	const I = mount(
		'<select aria-label="Country"><option>Choose</option><option value="pt">Portugal</option></select>',
	)
	const field = canvasElement.querySelector('select')!
	field.addEventListener('focus', () => {
		field.innerHTML = '<option>Choose</option><option value="pt">Portugal</option>'
	})
	await I.selectOption(country, 'Portugal')
	expect(field.value).toBe('pt')
})

test('selects in the select that focus replaces', async () => {
	const html =
		'<select aria-label="Country"><option>Choose</option><option value="pt">Portugal</option></select>'
	const I = mount(html)
	canvasElement.querySelector('select')!.addEventListener(
		'focus',
		(event) => {
			;(event.target as Element).outerHTML = html
		},
		{ once: true },
	)
	await I.selectOption(country, 'Portugal')
	expect(canvasElement.querySelector('select')!.value).toBe('pt')
})

test('accepts a change handler that rebuilds the selected option', async () => {
	const I = mount(
		'<select aria-label="Country"><option>Choose</option><option value="pt">Portugal</option></select>',
	)
	const field = canvasElement.querySelector('select')!
	let changes = 0
	field.addEventListener('change', () => {
		changes++
		const value = field.value
		field.innerHTML = '<option>Choose</option><option value="pt">Portugal</option>'
		field.value = value
	})
	await I.selectOption(country, 'Portugal')
	expect(field.value).toBe('pt')
	expect(changes).toBe(1)
})

test('waits for a change handler that commits the option later', async () => {
	const I = mount(
		'<select aria-label="Country"><option>Choose</option><option value="pt">Portugal</option></select>',
	)
	const field = canvasElement.querySelector('select')!
	let changes = 0
	let commit: ReturnType<typeof setTimeout> | undefined
	field.addEventListener('change', () => {
		changes++
		const value = field.value
		field.value = 'Choose'
		clearTimeout(commit)
		commit = setTimeout(() => {
			field.value = value
		}, 100)
	})
	await I.selectOption(country, 'Portugal')
	expect(field.value).toBe('pt')
	expect(changes).toBe(1)
})

test('finishes a slow selection that outlasts optionTimeout', async () => {
	const I = mount(
		'<select aria-label="Country"><option>Choose</option><option value="pt">Portugal</option></select>',
		{ optionTimeout: 250 },
		{ delay: 200 },
	)
	const field = canvasElement.querySelector('select')!
	let changes = 0
	field.addEventListener('change', () => changes++)
	await I.selectOption(country, 'Portugal')
	expect(field.value).toBe('pt')
	expect(changes).toBe(1)
})

test('retries a replaced select after a slow selection', async () => {
	const html =
		'<select aria-label="Country"><option>Choose</option><option value="pt">Portugal</option></select>'
	const I = mount(html, { optionTimeout: 250 }, { delay: 200 })
	canvasElement.querySelector('select')!.addEventListener(
		'focus',
		(event) => {
			;(event.target as Element).outerHTML = html
		},
		{ once: true },
	)
	await I.selectOption(country, 'Portugal')
	expect(canvasElement.querySelector('select')!.value).toBe('pt')
})

test('loads options into a replacement select', async () => {
	const I = mount('<select aria-label="Country"></select>')
	setTimeout(() => {
		canvasElement.innerHTML = select
	}, 30)
	await I.selectOption(country, 'Portugal')
	expect(await I.grabValueFrom(country)).toBe('pt')
})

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

test('reports a missing native option without selecting another value', async () => {
	const I = mount(select, { optionTimeout: 25 })
	await expect(I.selectOption(country, 'Spain')).rejects.toThrow('Unable to find')
	expect(await I.grabValueFrom(country)).toBe('Choose')
})

test('fills literal multiline text, tabs out and clears a textarea', async () => {
	const I = mount('<textarea aria-label="Notes">replace me</textarea><button>Next</button>')
	const notes = role('textbox', 'Notes')
	await I.fill(notes, '{Tab}[x]\r\nnext')
	expect(await I.grabValueFrom(notes)).toBe('{Tab}[x]\nnext')
	expect(document.activeElement).toBe(await I.see(role('button', 'Next')))
	await I.clear(notes)
	expect(await I.grabValueFrom(notes)).toBe('')
})

test('fills an input with literal keys and clears it on empty text', async () => {
	const I = mount('<input aria-label="Name" value="replace me">')
	const name = role('textbox', 'Name')
	await I.fill(name, '{Enter}[Ada]')
	expect(await I.grabValueFrom(name)).toBe('{Enter}[Ada]')
	await I.fill(name, '')
	expect(await I.grabValueFrom(name)).toBe('')
})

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

test('only selects inside the controlled popup', async () => {
	const I = mount(`<button role="combobox" aria-label="Country" aria-controls="choices"></button>
		<button role="option">Portugal</button>
		<div id="choices" role="listbox"><button role="option">Portugal</button></div>`)
	const clicked = vi.fn()
	canvasElement.querySelector<HTMLElement>('#choices')!.onclick = clicked
	await I.selectOption(country, 'Portugal')
	expect(clicked).toHaveBeenCalledTimes(1)
})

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

test('clicks the parent when the browser hit test reaches it', async () => {
	const I = mount('<label><span style="pointer-events:none" role="button">Open</span></label>')
	const clicked = vi.fn()
	canvasElement.querySelector('label')!.onclick = clicked
	await I.click(role('button', 'Open'))
	expect(clicked).toHaveBeenCalledTimes(1)
})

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

test('seeFocused waits for focus to arrive', async () => {
	const I = mount('<button>Open</button><button>Save</button>')
	setTimeout(() => canvasElement.querySelectorAll('button')[1]!.focus(), 25)
	await I.seeFocused(role('button', 'Save'))
})

test('seeFocused fails while another element has focus', async () => {
	const I = mount('<button>Open</button><button>Save</button>')
	canvasElement.querySelector('button')!.focus()
	await expect(I.seeFocused(role('button', 'Save'))).rejects.toThrow(/toHaveFocus/)
})

test('focus moves focus to the target', async () => {
	const I = mount('<button>Open</button><button>Save</button>')
	await I.focus(role('button', 'Save'))
	expect(document.activeElement).toBe(canvasElement.querySelectorAll('button')[1])
})

test('focus fails on an element that cannot take focus', async () => {
	const I = mount('<div role="note">Saved</div>')
	await expect(I.focus(role('note'))).rejects.toThrow(/toHaveFocus/)
})

test('tab moves focus forward and back', async () => {
	const I = mount('<button>Open</button><button>Save</button>')
	await I.focus(role('button', 'Open'))
	await I.tab()
	await I.seeFocused(role('button', 'Save'))
	await I.tab({ shift: true })
	await I.seeFocused(role('button', 'Open'))
})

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
