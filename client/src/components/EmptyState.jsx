import { Box, Typography } from '@mui/material';

// Centered message for empty lists, errors and missing pages
export default function EmptyState({ title, text, action }) {
  return (
    <Box textAlign="center" py={8} px={2}>
      <Typography variant="h6" gutterBottom>{title}</Typography>
      {text && <Typography color="text.secondary">{text}</Typography>}
      {action && <Box mt={3}>{action}</Box>}
    </Box>
  );
}
