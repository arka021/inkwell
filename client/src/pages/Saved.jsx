import { useState } from 'react';
import { Container, Typography } from '@mui/material';
import StoryList from '../components/StoryList';

export default function Saved() {
  const [page, setPage] = useState(1);
  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <Typography variant="h4" component="h1" mb={3}>Saved stories</Typography>
      <StoryList
        path="/posts/saved"
        page={page}
        onPage={setPage}
        emptyTitle="Nothing saved yet"
        emptyText="Open a story and press Save to keep it here."
      />
    </Container>
  );
}
