import { contract } from './contract'
import { useEffect, useId, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '../shadcn/button'
import { Checkbox } from '../shadcn/checkbox'
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '../shadcn/dialog'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '../shadcn/dropdown-menu'
import { Input } from '../shadcn/input'
import { Label } from '../shadcn/label'
import { NativeSelect, NativeSelectOption } from '../shadcn/native-select'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../shadcn/select'
import { Toaster } from '../shadcn/sonner'
import { Switch } from '../shadcn/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../shadcn/tabs'
import { Textarea } from '../shadcn/textarea'

const ButtonFixture = () => {
	const [saved, setSaved] = useState(false)
	return (
		<div className="grid justify-items-start gap-4">
			<Button onClick={() => setSaved(true)}>{contract.button.name}</Button>
			{saved && <p>{contract.button.outcome}</p>}
		</div>
	)
}

const ButtonDisabledFixture = () => <Button disabled>{contract['button-disabled'].name}</Button>

const TextboxFixture = () => (
	<div className="grid w-full max-w-sm gap-2">
		<Label htmlFor="email">{contract.textbox.label}</Label>
		<Input id="email" />
	</div>
)

const TextareaFixture = () => (
	<div className="grid w-full max-w-sm gap-2">
		<Label htmlFor="comment">{contract.textarea.label}</Label>
		<Textarea id="comment" />
	</div>
)

const CheckboxFixture = () => (
	<div className="flex items-center gap-2">
		<Checkbox id="remember" />
		<Label htmlFor="remember">{contract.checkbox.label}</Label>
	</div>
)

const SwitchFixture = () => (
	<div className="flex items-center gap-2">
		<Switch id="notifications" />
		<Label htmlFor="notifications">{contract.switch.label}</Label>
	</div>
)

const NativeSelectFixture = () => (
	<div className="grid w-full max-w-sm gap-2">
		<Label htmlFor="size">{contract['native-select'].label}</Label>
		<NativeSelect id="size" defaultValue={contract['native-select'].options[0]}>
			{contract['native-select'].options.map((option) => (
				<NativeSelectOption key={option} value={option}>
					{option}
				</NativeSelectOption>
			))}
		</NativeSelect>
	</div>
)

const ComboboxFixture = () => (
	<div className="grid w-full max-w-sm gap-2">
		<Label htmlFor="country">{contract.combobox.label}</Label>
		<Select>
			<SelectTrigger id="country" className="w-full">
				<SelectValue placeholder="Choose a country" />
			</SelectTrigger>
			<SelectContent>
				{contract.combobox.options.map((option) => (
					<SelectItem key={option} value={option}>
						{option}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	</div>
)

const DialogFixture = () => {
	const c = contract.dialog
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button>{c.trigger}</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{c.title}</DialogTitle>
					<DialogDescription>{c.content}</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline">{c.close}</Button>
					</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

const MenuFixture = () => {
	const c = contract.menu
	const [chosen, setChosen] = useState(false)
	return (
		<div className="grid justify-items-start gap-4">
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant="outline">{c.trigger}</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					{c.items.map((item) => (
						<DropdownMenuItem key={item} onSelect={() => setChosen(item === c.choice)}>
							{item}
						</DropdownMenuItem>
					))}
				</DropdownMenuContent>
			</DropdownMenu>
			{chosen && <p>{c.outcome}</p>}
		</div>
	)
}

const TabsFixture = () => {
	const c = contract.tabs
	return (
		<Tabs defaultValue={c.tabs[0]} className="w-full max-w-sm">
			<TabsList aria-label="Account">
				{c.tabs.map((tab) => (
					<TabsTrigger key={tab} value={tab}>
						{tab}
					</TabsTrigger>
				))}
			</TabsList>
			{c.tabs.map((tab) => (
				<TabsContent key={tab} value={tab} className="rounded-lg border p-4">
					{c.panels[tab]}
				</TabsContent>
			))}
		</Tabs>
	)
}

const StatusFixture = () => {
	const c = contract.status
	const id = useId()
	useEffect(() => () => void toast.dismiss(id), [id])
	return (
		<>
			<Toaster theme="light" />
			<Button onClick={() => toast(c.message, { id, duration: 2000 })}>{c.trigger}</Button>
		</>
	)
}

export const kit = {
	ButtonFixture,
	ButtonDisabledFixture,
	TextboxFixture,
	TextareaFixture,
	CheckboxFixture,
	SwitchFixture,
	NativeSelectFixture,
	ComboboxFixture,
	DialogFixture,
	MenuFixture,
	TabsFixture,
	StatusFixture,
}
