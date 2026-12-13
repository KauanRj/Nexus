import { createReactBlockSpec } from '@blocknote/react'
import { BlockNoteSchema, createHeadingBlockSpec, defaultBlockSpecs, defaultInlineContentSpecs, defaultStyleSpecs } from '@blocknote/core'

const createCalloutBlock = createReactBlockSpec({
  type: 'callout',
  propSchema: { tone: { default: 'info', values: ['info', 'success', 'warning', 'danger'] as const } },
  content: 'inline',
}, {
  render: ({ block, contentRef }) => <aside className={`nexus-callout nexus-callout-${block.props.tone}`}><span aria-hidden="true">ⓘ</span><div ref={contentRef} /></aside>,
})

const createAccessibleChecklistBlock = createReactBlockSpec(defaultBlockSpecs.checkListItem.config, {
  render: ({ block, editor, contentRef }) => <div className="notes-checklist-item">
    <input type="checkbox" aria-label="Marcar item da checklist" checked={block.props.checked} onChange={(event) => editor.updateBlock(block, { props: { checked: event.currentTarget.checked } })} />
    <div className="bn-inline-content" ref={contentRef} />
  </div>,
})

export const noteEditorSchema = BlockNoteSchema.create({
  blockSpecs: {
    paragraph: defaultBlockSpecs.paragraph,
    heading: createHeadingBlockSpec({ levels: [1, 2, 3] }),
    bulletListItem: defaultBlockSpecs.bulletListItem,
    numberedListItem: defaultBlockSpecs.numberedListItem,
    checkListItem: createAccessibleChecklistBlock(),
    codeBlock: defaultBlockSpecs.codeBlock,
    quote: defaultBlockSpecs.quote,
    divider: defaultBlockSpecs.divider,
    callout: createCalloutBlock(),
  },
  inlineContentSpecs: {
    text: defaultInlineContentSpecs.text,
    link: defaultInlineContentSpecs.link,
  },
  styleSpecs: {
    bold: defaultStyleSpecs.bold,
    italic: defaultStyleSpecs.italic,
    underline: defaultStyleSpecs.underline,
    strike: defaultStyleSpecs.strike,
    code: defaultStyleSpecs.code,
  },
})
