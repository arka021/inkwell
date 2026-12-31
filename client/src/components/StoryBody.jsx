import { styled } from '@mui/material';
import { SERIF } from '../theme';

// Typography shared by the story page and the editor, so writing looks like the result
const StoryBody = styled('div')(({ theme }) => ({
  fontFamily: SERIF,
  fontSize: '1.1875rem',
  lineHeight: 1.8,
  '& p': { margin: '0 0 1em' },
  '& h2': { fontSize: '1.625rem', lineHeight: 1.3, margin: '1.6em 0 .5em' },
  '& h3': { fontSize: '1.3125rem', lineHeight: 1.35, margin: '1.4em 0 .4em' },
  '& > :not(* + *), & .ProseMirror > :not(* + *)': { marginTop: 0 },
  '& a': { color: theme.palette.primary.main },
  '& ul, & ol': { paddingLeft: '1.5em', margin: '0 0 1em' },
  '& li p': { margin: 0 },
  '& blockquote': { margin: '0 0 1em', paddingLeft: '1em', borderLeft: `3px solid ${theme.palette.divider}`, color: theme.palette.text.secondary },
  '& code': { fontSize: '.85em', backgroundColor: theme.palette.action.hover, borderRadius: 4, padding: '.1em .3em' },
  '& pre': { overflowX: 'auto', padding: '1em', borderRadius: 8, backgroundColor: theme.palette.action.hover, lineHeight: 1.5 },
  '& pre code': { background: 'none', padding: 0 },
  '& hr': { border: 0, borderTop: `1px solid ${theme.palette.divider}`, margin: '2em 0' },
}));

export default StoryBody;
