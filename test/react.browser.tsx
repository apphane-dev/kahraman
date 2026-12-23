import { Select as Ark, createListCollection } from '@ark-ui/react/select'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
	Button,
	Label,
	ListBox,
	ListBoxItem,
	Popover,
	Select as AriaSelect,
	SelectValue,
} from 'react-aria-components'
import { test } from 'vitest'
import { button, role, text } from '../src/index'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './shadcn/tabs'
import { mount } from './ui'

function render(element: ReactNode) {
	return mount((canvas) => {
		const root = createRoot(canvas)
		root.render(element)
		return () => root.unmount()
	})
}

// Seen in: https://github.com/mui/material-ui/blob/d217bc12804529f21507ff2b24974f59ae123f18/packages/mui-material/src/Modal/ModalManager.ts#L120
test('MUI selects from the modal menu while the trigger is hidden', async () => {
	const I = render(
		<Select defaultValue="es" inputProps={{ 'aria-label': 'Country' }}>
			<MenuItem value="es">Spain</MenuItem>
			<MenuItem value="pt">Portugal</MenuItem>
		</Select>,
	)
	const country = role('combobox', 'Country')
	await I.selectOption(country, 'Portugal')
	await I.see(text('Portugal').within(country))
})

// Seen in: https://github.com/apphane-dev/kahraman/issues/10
test('Ark UI updates the selection when the picker opens again', async () => {
	const collection = createListCollection({ items: ['Antalya', 'Bodrum'] })
	const I = render(
		<Ark.Root collection={collection}>
			<Ark.Label>Harbour</Ark.Label>
			<Ark.Control>
				<Ark.Trigger>
					<Ark.ValueText placeholder="Choose" />
				</Ark.Trigger>
			</Ark.Control>
			<Ark.Positioner>
				<Ark.Content>
					{collection.items.map((item) => (
						<Ark.Item key={item} item={item}>
							<Ark.ItemText>{item}</Ark.ItemText>
						</Ark.Item>
					))}
				</Ark.Content>
			</Ark.Positioner>
			<Ark.HiddenSelect />
		</Ark.Root>,
	)
	const harbour = role('combobox', 'Harbour')
	for (const name of collection.items) {
		await I.selectOption(harbour, name)
		await I.see(text(name).within(harbour))
	}
})

// Seen in: https://github.com/adobe/react-spectrum/blob/main/packages/react-aria-components/src/Select.tsx
test('React Aria opens a listbox from a labelled button', async () => {
	const I = render(
		<AriaSelect defaultValue="es">
			<Label>Country</Label>
			<Button>
				<SelectValue />
			</Button>
			<Popover>
				<ListBox>
					<ListBoxItem id="es">Spain</ListBoxItem>
					<ListBoxItem id="pt">Portugal</ListBoxItem>
				</ListBox>
			</Popover>
		</AriaSelect>,
	)
	await I.click(button(/Country/))
	await I.click(role('option', 'Portugal'))
	await I.see(button(/Portugal/))
})

// Seen in: https://github.com/shadcn-ui/ui/blob/481d523374745e77d0cf9c53a4115ab5dd7c8481/apps/v4/registry/new-york-v4/ui/tabs.tsx
test('shadcn/ui vertical tabs follow the down arrow', async () => {
	const I = render(
		<Tabs orientation="vertical" defaultValue="profile">
			<TabsList aria-label="Account">
				<TabsTrigger value="profile">Profile</TabsTrigger>
				<TabsTrigger value="billing">Billing</TabsTrigger>
			</TabsList>
			<TabsContent value="profile">Profile details</TabsContent>
			<TabsContent value="billing">Billing details</TabsContent>
		</Tabs>,
	)
	await I.click(role('tab', 'Profile'))
	await I.press('{ArrowDown}')
	await I.seeAttribute(role('tab', 'Billing'), 'aria-selected', 'true')
	await I.see(role('tabpanel', 'Billing'))
})
