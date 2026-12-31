import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Skeleton, Stack, Typography } from '@mui/material';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import EmptyState from './EmptyState';
import FollowButton from './FollowButton';
import UserAvatar from './UserAvatar';

// People returned by the given API path, each with a follow button
export default function PeopleList({ path, search, emptyText, onOpen }) {
  const { user } = useAuth();
  const [people, setPeople] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    api.get(path, { params: { search }, signal: controller.signal })
      .then((r) => setPeople(r.data))
      .catch((err) => !controller.signal.aborted && setError(errorMessage(err, 'Could not load people')));
    return () => controller.abort();
  }, [path, search]);

  if (error) return <EmptyState title={error} />;
  if (!people) return <Skeleton variant="rounded" height={160} />;
  if (people.length === 0) return <EmptyState title={emptyText} />;

  const setFollowing = (id, isFollowing) =>
    setPeople((prev) => prev.map((p) => (p.id === id ? { ...p, isFollowing } : p)));

  return (
    <Stack spacing={2}>
      {people.map((p) => (
        <Stack key={p.id} direction="row" spacing={1.5} alignItems="center">
          <Link to={`/profile/${p.id}`} onClick={onOpen} aria-label={`${p.username}'s profile`}>
            <UserAvatar name={p.username} src={p.avatarUrl} size={44} />
          </Link>
          <Box flexGrow={1} minWidth={0}>
            <Typography component={Link} to={`/profile/${p.id}`} onClick={onOpen} variant="subtitle2" color="text.primary" sx={{ textDecoration: 'none' }}>
              {p.username}
            </Typography>
            {p.bio && <Typography variant="body2" color="text.secondary" noWrap>{p.bio}</Typography>}
          </Box>
          {user && user.id !== p.id && (
            <FollowButton userId={p.id} isFollowing={p.isFollowing} onChange={(v) => setFollowing(p.id, v)} />
          )}
        </Stack>
      ))}
    </Stack>
  );
}
