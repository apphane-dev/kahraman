import type { Fixtures } from './scenarios'
import { defineComponent, ref, type Component } from 'vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Menu from 'primevue/menu'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import Textarea from 'primevue/textarea'
import ToggleSwitch from 'primevue/toggleswitch'
import { contract as c } from './contract'

const ButtonFixture = defineComponent({
	components: { Button },
	setup: () => ({ c: c.button, saved: ref(false) }),
	template: '<Button :label="c.name" @click="saved=true"/><p v-if="saved">{{c.outcome}}</p>',
})
const ButtonDisabledFixture = defineComponent({
	components: { Button },
	setup: () => ({ c: c['button-disabled'] }),
	template: '<Button disabled :label="c.name"/>',
})
const TextboxFixture = defineComponent({
	components: { InputText },
	setup: () => ({ c: c.textbox, value: ref('') }),
	template: '<InputText v-model="value" :aria-label="c.label"/>',
})
const TextareaFixture = defineComponent({
	components: { Textarea },
	setup: () => ({ c: c.textarea, value: ref('') }),
	template: '<Textarea v-model="value" :aria-label="c.label"/>',
})
const CheckboxFixture = defineComponent({
	components: { Checkbox },
	setup: () => ({ c: c.checkbox, value: ref(false) }),
	template: '<Checkbox binary v-model="value" :aria-label="c.label"/>',
})
const SwitchFixture = defineComponent({
	components: { ToggleSwitch },
	setup: () => ({ c: c.switch, value: ref(false) }),
	template: '<ToggleSwitch v-model="value" :aria-label="c.label"/>',
})
const ComboboxFixture = defineComponent({
	components: { Select },
	setup: () => ({ c: c.combobox, value: ref() }),
	template: '<Select v-model="value" :options="c.options" :aria-label="c.label"/>',
})
const DialogFixture = defineComponent({
	components: { Button, Dialog },
	setup: () => ({ c: c.dialog, open: ref(false) }),
	template: `<Button :label="c.trigger" @click="open=true"/>
 <Dialog modal v-model:visible="open" :header="c.title">
 <p>{{c.content}}</p><Button :label="c.close" @click="open=false"/>
 </Dialog>`,
})
const MenuFixture = defineComponent({
	components: { Button, Menu },
	setup() {
		const chosen = ref('')
		const items = c.menu.items.map((label) => ({
			label,
			command: () => {
				chosen.value = label
			},
		}))
		return { c: c.menu, items, chosen }
	},
	template: `<Button :label="c.trigger" @click="$refs.actions.toggle($event)"/>
 <Menu ref="actions" :model="items" popup/>
 <p v-if="chosen===c.choice">{{c.outcome}}</p>`,
})
const TabsFixture = defineComponent({
	components: { Tabs, TabList, Tab, TabPanels, TabPanel },
	setup: () => ({ c: c.tabs }),
	template: `<Tabs :value="c.tabs[0]">
 <TabList><Tab v-for="name in c.tabs" :key="name" :value="name">{{name}}</Tab></TabList>
 <TabPanels><TabPanel v-for="name in c.tabs" :key="name" :value="name">{{c.panels[name]}}</TabPanel></TabPanels>
 </Tabs>`,
})
const StatusFixture = defineComponent({
	components: { Button, Message },
	setup: () => ({ c: c.status, active: ref(false) }),
	template: `<Button :label="c.trigger" @click="active=true"/>
 <Message v-if="active" :life="1000" @life-end="active=false">{{c.message}}</Message>`,
})
export const kit: Fixtures<Component> = {
	ButtonFixture,
	ButtonDisabledFixture,
	TextboxFixture,
	TextareaFixture,
	CheckboxFixture,
	SwitchFixture,
	ComboboxFixture,
	DialogFixture,
	MenuFixture,
	TabsFixture,
	StatusFixture,
}
