import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Box, Divider, IconButton, Tooltip } from '@mui/material';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatItalicIcon from '@mui/icons-material/FormatItalic';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import CodeIcon from '@mui/icons-material/Code';
import LinkIcon from '@mui/icons-material/Link';
import UndoIcon from '@mui/icons-material/Undo';
import RedoIcon from '@mui/icons-material/Redo';
import StoryBody from './StoryBody';

const extensions = [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false } })];

function setLink(editor) {
  const current = editor.getAttributes('link').href || '';
  const answer = window.prompt('Link address (leave empty to remove)', current);
  if (answer === null) return;
  const chain = editor.chain().focus().extendMarkRange('link');
  const address = answer.trim();
  if (!address) return chain.unsetLink().run();
  const href = /^(https?:|mailto:)/i.test(address) ? address : `https://${address}`;
  if (editor.state.selection.empty && !current) {
    return editor.chain().focus().insertContent({ type: 'text', text: address, marks: [{ type: 'link', attrs: { href } }] }).run();
  }
  chain.setLink({ href }).run();
}

const headingIcon = (level) => (
  <Box component="span" sx={{ fontSize: 15, fontWeight: 700, width: 24, lineHeight: '24px' }}>H{level}</Box>
);

const BUTTONS = [
  { label: 'Heading', icon: headingIcon(1), active: (e) => e.isActive('heading', { level: 2 }), run: (c) => c.toggleHeading({ level: 2 }) },
  { label: 'Subheading', icon: headingIcon(2), active: (e) => e.isActive('heading', { level: 3 }), run: (c) => c.toggleHeading({ level: 3 }) },
  { label: 'Bold', icon: <FormatBoldIcon />, active: (e) => e.isActive('bold'), run: (c) => c.toggleBold() },
  { label: 'Italic', icon: <FormatItalicIcon />, active: (e) => e.isActive('italic'), run: (c) => c.toggleItalic() },
  { label: 'Link', icon: <LinkIcon />, active: (e) => e.isActive('link'), custom: setLink },
  { label: 'Bulleted list', icon: <FormatListBulletedIcon />, active: (e) => e.isActive('bulletList'), run: (c) => c.toggleBulletList() },
  { label: 'Numbered list', icon: <FormatListNumberedIcon />, active: (e) => e.isActive('orderedList'), run: (c) => c.toggleOrderedList() },
  { label: 'Quote', icon: <FormatQuoteIcon />, active: (e) => e.isActive('blockquote'), run: (c) => c.toggleBlockquote() },
  { label: 'Code', icon: <CodeIcon />, active: (e) => e.isActive('codeBlock'), run: (c) => c.toggleCodeBlock() },
  { label: 'Undo', icon: <UndoIcon />, active: () => false, run: (c) => c.undo() },
  { label: 'Redo', icon: <RedoIcon />, active: () => false, run: (c) => c.redo() },
];

function Toolbar({ editor }) {
  const active = useEditorState({ editor, selector: ({ editor: e }) => BUTTONS.map((b) => b.active(e)) });
  return (
    <Box role="toolbar" aria-label="Formatting" sx={{ display: 'flex', flexWrap: 'wrap', p: 0.5 }}>
      {BUTTONS.map((b, i) => (
        <Tooltip key={b.label} title={b.label}>
          <IconButton
            size="small"
            aria-label={b.label}
            aria-pressed={active[i]}
            color={active[i] ? 'primary' : 'default'}
            onMouseDown={(e) => e.preventDefault()} // keep the text selected
            onClick={() => (b.custom ? b.custom(editor) : b.run(editor.chain().focus()).run())}
          >
            {b.icon}
          </IconButton>
        </Tooltip>
      ))}
    </Box>
  );
}

// Formatted text box. initialHtml is only read once, when the editor opens.
export default function RichEditor({ initialHtml, onChange }) {
  const editor = useEditor({
    extensions,
    content: initialHtml,
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
    editorProps: { attributes: { 'aria-label': 'Story text', role: 'textbox', 'aria-multiline': 'true' } },
  });
  if (!editor) return null;

  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper', '&:focus-within': { borderColor: 'primary.main' } }}>
      <Toolbar editor={editor} />
      <Divider />
      <StoryBody sx={{ '& .ProseMirror': { minHeight: 320, p: 2, outline: 'none' } }}>
        <EditorContent editor={editor} />
      </StoryBody>
    </Box>
  );
}
