import { Link, useNavigate } from 'react-router-dom';
import { Box, Card, CardActionArea, CardContent, CardMedia, Chip, Stack, Typography } from '@mui/material';
import { fileUrl } from '../api';
import { count, longDate, readingTime } from '../utils/format';
import UserAvatar from './UserAvatar';

const clamp = (lines) => ({
  display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden',
});

export default function StoryCard({ post }) {
  const navigate = useNavigate();
  return (
    <Card variant="outlined" sx={{ mb: 2, transition: 'border-color .15s', '&:hover': { borderColor: 'primary.main' } }}>
      <CardActionArea component={Link} to={`/posts/${post._id}`}>
        {post.coverUrl && <CardMedia component="img" image={fileUrl(post.coverUrl)} alt="" loading="lazy" sx={{ height: 220 }} />}
        <CardContent sx={{ p: 3, pb: post.tags.length ? 1.5 : 3 }}>
          <Stack direction="row" spacing={1} alignItems="center" mb={1.5}>
            <UserAvatar name={post.authorName} src={post.authorAvatar} size={28} />
            <Typography variant="body2" color="text.secondary">
              <Box component="span" color="text.primary" fontWeight={600}>{post.authorName}</Box>
              {' · '}{longDate(post.publishedAt)}
            </Typography>
          </Stack>
          <Typography variant="h5" component="h2" gutterBottom sx={clamp(2)}>{post.title}</Typography>
          <Typography color="text.secondary" sx={clamp(3)}>{post.content}</Typography>
          <Typography variant="body2" color="text.secondary" mt={2}>
            {readingTime(post.content)} · {count(post.likes.length, 'like')} · {count(post.comments.length, 'comment')}
          </Typography>
        </CardContent>
      </CardActionArea>
      {post.tags.length > 0 && (
        <Stack direction="row" flexWrap="wrap" gap={1} px={3} pb={2.5}>
          {post.tags.map((t) => <Chip key={t} size="small" label={t} variant="outlined" onClick={() => navigate(`/?tag=${encodeURIComponent(t)}`)} />)}
        </Stack>
      )}
    </Card>
  );
}
