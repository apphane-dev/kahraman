import type { ComponentProps } from 'astro/types';
import type { Code } from 'astro:components';

export const kahramanTheme = {
  name: 'kahraman-ink',
  type: 'dark',
  colors: {
    'editor.background': '#19191c',
    'editor.foreground': '#faf9f5',
  },
  settings: [
    { settings: { foreground: '#faf9f5', background: '#19191c' } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#c4c4ca', fontStyle: 'normal' } },
    { scope: ['keyword', 'storage.type', 'storage.modifier', 'keyword.control'], settings: { foreground: '#f4a8d9' } },
    { scope: ['keyword.operator'], settings: { foreground: '#c4c4ca' } },
    { scope: ['entity.name.function', 'support.function', 'meta.function-call'], settings: { foreground: '#a6b0ff' } },
    { scope: ['variable.other.property', 'meta.property.object'], settings: { foreground: '#faf9f5' } },
    { scope: ['string', 'string.quoted', 'string.template', 'punctuation.definition.string'], settings: { foreground: '#b6e3aa' } },
    { scope: ['string.regexp', 'constant.other.character-class'], settings: { foreground: '#ffbd87' } },
    { scope: ['constant.numeric', 'constant.language', 'constant.language.boolean'], settings: { foreground: '#ffbd87' } },
    { scope: ['variable', 'variable.other.readwrite', 'meta.definition.variable'], settings: { foreground: '#faf9f5' } },
    { scope: ['variable.language', 'variable.language.this'], settings: { foreground: '#a6b0ff', fontStyle: 'normal' } },
    { scope: ['entity.name.type', 'support.type', 'entity.name.class'], settings: { foreground: '#a6b0ff' } },
    { scope: ['punctuation', 'meta.brace', 'punctuation.accessor'], settings: { foreground: '#c4c4ca' } },
    { scope: ['variable.parameter'], settings: { foreground: '#faf9f5' } },
  ],
} satisfies NonNullable<ComponentProps<typeof Code>['theme']>;
