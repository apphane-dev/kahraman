import {
	Button,
	Checkbox,
	Menu,
	Modal,
	NativeSelect,
	Notification,
	Select,
	Switch,
	Tabs,
	Textarea,
	TextInput,
} from '@mantine/core'
import { useTimeout } from '@mantine/hooks'
import { useState } from 'react'
import { contract as c } from './contract'

function ButtonFixture() {
	const [saved, save] = useState(false)
	return (
		<>
			<Button onClick={() => save(true)}>{c.button.name}</Button>
			{saved && <p>{c.button.outcome}</p>}
		</>
	)
}

function DialogFixture() {
	const [opened, setOpen] = useState(false)
	const close = () => setOpen(false)
	return (
		<>
			<Button onClick={() => setOpen(true)}>{c.dialog.trigger}</Button>
			<Modal opened={opened} onClose={close} title={c.dialog.title}>
				<p>{c.dialog.content}</p>
				<Button onClick={close}>{c.dialog.close}</Button>
			</Modal>
		</>
	)
}

function MenuFixture() {
	const [chosen, choose] = useState('')
	return (
		<>
			<Menu>
				<Menu.Target>
					<Button>{c.menu.trigger}</Button>
				</Menu.Target>
				<Menu.Dropdown>
					{c.menu.items.map((item) => (
						<Menu.Item key={item} onClick={() => choose(item)}>
							{item}
						</Menu.Item>
					))}
				</Menu.Dropdown>
			</Menu>
			{chosen === c.menu.choice && <p>{c.menu.outcome}</p>}
		</>
	)
}

function TabsFixture() {
	return (
		<Tabs defaultValue={c.tabs.tabs[0]}>
			<Tabs.List>
				{c.tabs.tabs.map((name) => (
					<Tabs.Tab value={name} key={name}>
						{name}
					</Tabs.Tab>
				))}
			</Tabs.List>
			{c.tabs.tabs.map((name) => (
				<Tabs.Panel value={name} key={name}>
					{c.tabs.panels[name]}
				</Tabs.Panel>
			))}
		</Tabs>
	)
}

function StatusFixture() {
	const [active, setActive] = useState(false)
	const { start } = useTimeout(() => setActive(false), 1000)
	return (
		<>
			<Button
				onClick={() => {
					setActive(true)
					start()
				}}
			>
				{c.status.trigger}
			</Button>
			{active && <Notification>{c.status.message}</Notification>}
		</>
	)
}

export const kit = {
	ButtonFixture,
	ButtonDisabledFixture: () => <Button disabled>{c['button-disabled'].name}</Button>,
	TextboxFixture: () => <TextInput label={c.textbox.label} />,
	TextareaFixture: () => <Textarea label={c.textarea.label} />,
	CheckboxFixture: () => <Checkbox label={c.checkbox.label} />,
	SwitchFixture: () => <Switch label={c.switch.label} />,
	NativeSelectFixture: () => (
		<NativeSelect label={c['native-select'].label} data={[...c['native-select'].options]} />
	),
	ComboboxFixture: () => <Select label={c.combobox.label} data={[...c.combobox.options]} />,
	DialogFixture,
	MenuFixture,
	TabsFixture,
	StatusFixture,
}
