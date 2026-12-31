import { Link } from 'react-router-dom';
import { Button } from '@mui/material';
import EmptyState from '../components/EmptyState';

export default function NotFound() {
  return (
    <EmptyState
      title="Page not found"
      text="The link may be wrong, or the page may have been removed."
      action={<Button component={Link} to="/" variant="contained">Go to stories</Button>}
    />
  );
}
