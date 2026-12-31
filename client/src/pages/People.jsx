import { useEffect, useState } from 'react';
import { Container, InputAdornment, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PeopleList from '../components/PeopleList';

export default function People() {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');

  // Wait until typing pauses before searching
  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 3, md: 5 } }}>
      <Typography variant="h4" component="h1" mb={3}>Find people</Typography>
      <TextField
        fullWidth
        placeholder="Search by username"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        sx={{ mb: 3 }}
        slotProps={{
          htmlInput: { 'aria-label': 'Search by username' },
          input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> },
        }}
      />
      <PeopleList path="/auth/people" search={search} emptyText="No one found" />
    </Container>
  );
}
