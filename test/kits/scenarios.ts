import { button, role, text, type BaseActor } from '../../src/index'
import { contract } from './contract'

function edit(c: { label: string; value: string }) {
	return async (I: BaseActor) => {
		const field = role('textbox', c.label)
		await I.fill(field, c.value)
		await I.seeInField(field, c.value)
		await I.clear(field)
		await I.seeInField(field, '')
	}
}

export const scenarios = {
	button: async (I) => {
		const c = contract.button
		await I.click(button(c.name))
		await I.see(text(c.outcome))
	},
	'button-disabled': async (I) => {
		await I.seeDisabled(button(contract['button-disabled'].name))
	},
	textbox: edit(contract.textbox),
	textarea: edit(contract.textarea),
	checkbox: async (I) => {
		const box = role('checkbox', contract.checkbox.label)
		await I.dontSeeChecked(box)
		await I.click(box)
		await I.seeChecked(box)
	},
	switch: async (I) => {
		const toggle = role('switch', contract.switch.label)
		await I.dontSeeChecked(toggle)
		await I.click(toggle)
		await I.seeChecked(toggle)
	},
	'native-select': async (I) => {
		const c = contract['native-select']
		const field = role('combobox', c.label)
		await I.selectOption(field, c.choice)
		await I.seeInField(field, c.choice)
	},
	combobox: async (I) => {
		const c = contract.combobox
		const box = role('combobox', c.label)
		await I.selectOption(box, c.choice)
		// An <input> combobox exposes its value; any other element, its text.
		if ((await I.see(box)) instanceof HTMLInputElement) {
			await I.seeInField(box, c.choice)
		} else {
			await I.see(text(c.choice).within(box))
		}
	},
	dialog: async (I) => {
		const c = contract.dialog
		await I.click(button(c.trigger))
		await I.see(role('dialog', c.title).wait())
		await I.see(text(c.content))
		await I.click(button(c.close))
		await I.waitExit(role('dialog'))
	},
	menu: async (I: BaseActor, clickLabel = false) => {
		const c = contract.menu
		await I.click(button(c.trigger))
		const item = role('menuitem', c.choice)
		await I.click(clickLabel ? text(c.choice).within(item) : item)
		await I.see(text(c.outcome))
	},
	tabs: async (I) => {
		const c = contract.tabs
		await I.click(role('tab', c.choice))
		await I.seeAttribute(role('tab', c.choice), 'aria-selected', 'true')
		await I.see(role('tabpanel', c.choice))
		await I.see(text(c.panels[c.choice]))
	},
	status: async (I) => {
		const c = contract.status
		await I.click(button(c.trigger))
		await I.see(text(c.message).wait())
		await I.waitExit(text(c.message))
	},
} satisfies Record<string, (I: BaseActor) => Promise<void>>

async function checkboxSwitch(I: BaseActor) {
	const toggle = role('checkbox', contract.switch.label)
	await I.dontSeeChecked(toggle)
	await I.click(toggle)
	await I.seeChecked(toggle)
}

async function buttonSelect(I: BaseActor) {
	const trigger = button(/Country/)
	await I.selectOption(trigger, contract.combobox.choice)
	await I.see(text(contract.combobox.choice).within(trigger))
}

export type Control<T> = readonly [string, T, (I: BaseActor) => Promise<void>]

export async function runPage(I: BaseActor, cases: readonly Control<unknown>[]) {
	for (const [, , check] of cases) {
		// Each action depends on the focus and overlays left by the preceding control.
		// oxlint-disable-next-line no-await-in-loop
		await check(I)
	}
}

export interface Fixtures<T> {
	ButtonFixture: T
	ButtonDisabledFixture: T
	TextboxFixture: T
	TextareaFixture: T
	CheckboxFixture: T
	SwitchFixture: T
	NativeSelectFixture?: T
	ComboboxFixture: T
	DialogFixture: T
	MenuFixture: T
	TabsFixture: T
	StatusFixture: T
}

export function controls<T>(
	kit: Fixtures<T>,
	pattern: { checkboxSwitch?: boolean; buttonSelect?: boolean; menuItemLabel?: boolean } = {},
) {
	const cases: Control<T>[] = [
		['button', kit.ButtonFixture, scenarios.button],
		['disabled button', kit.ButtonDisabledFixture, scenarios['button-disabled']],
		['textbox', kit.TextboxFixture, scenarios.textbox],
		['textarea', kit.TextareaFixture, scenarios.textarea],
		['checkbox', kit.CheckboxFixture, scenarios.checkbox],
		['switch', kit.SwitchFixture, pattern.checkboxSwitch ? checkboxSwitch : scenarios.switch],
	]
	if (kit.NativeSelectFixture) {
		cases.push(['native select', kit.NativeSelectFixture, scenarios['native-select']])
	}
	cases.push(
		['combobox', kit.ComboboxFixture, pattern.buttonSelect ? buttonSelect : scenarios.combobox],
		['dialog', kit.DialogFixture, scenarios.dialog],
		['menu', kit.MenuFixture, (I) => scenarios.menu(I, pattern.menuItemLabel)],
		['tabs', kit.TabsFixture, scenarios.tabs],
		['status', kit.StatusFixture, scenarios.status],
	)
	return cases
}
