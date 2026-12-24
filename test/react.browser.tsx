import { useEffect, useState, useMemo } from 'react'
import { Select as Ark, createListCollection } from '@ark-ui/react/select'
import { test } from 'vitest'
import { role, text } from '../src/index'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './shadcn/tabs'
import { render } from './kits/react'

const harbours = ['Antalya', 'Bodrum', 'Çeşme']

function HarbourPicker({ remote = false }: { remote?: boolean }) {
	const [open, setOpen] = useState(false)
	const [loaded, setLoaded] = useState(!remote)
	useEffect(() => {
		if (!open || loaded) {
			return
		}
		const timer = setTimeout(() => setLoaded(true), 200)
		return () => clearTimeout(timer)
	}, [open, loaded])
	const collection = useMemo(
		() => createListCollection({ items: loaded ? harbours : [] }),
		[loaded],
	)
	return (
		<Ark.Root collection={collection} onOpenChange={(details) => setOpen(details.open)}>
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
		</Ark.Root>
	)
}

// Seen in: https://github.com/apphane-dev/kahraman/issues/10
test('Ark UI waits for the collection to load after opening', async () => {
	const I = render(<HarbourPicker remote />)
	const harbour = role('combobox', 'Harbour')
	await I.selectOption(harbour, 'Çeşme')
	await I.see(text('Çeşme').within(harbour))
})

// Seen in: https://github.com/apphane-dev/kahraman/issues/10
test('Ark UI updates the selection when the picker opens again', async () => {
	const I = render(<HarbourPicker />)
	const harbour = role('combobox', 'Harbour')
	async function pick(name: string) {
		await I.selectOption(harbour, name)
		await I.see(text(name).within(harbour))
	}
	await pick('Antalya')
	await pick('Bodrum')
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
	await I.seeAttribute(role('tablist', 'Account'), 'aria-orientation', 'vertical')
	await I.click(role('tab', 'Profile'))
	await I.press('{ArrowDown}')
	await I.seeAttribute(role('tab', 'Billing'), 'aria-selected', 'true')
	await I.see(role('tabpanel', 'Billing'))
})
