import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Container, Card, CardContent, Stack, Typography, Button, Alert, Badge, IconButton } from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import api, { errorMessage } from '../api';
import { useNotify } from '../context/NotifyContext';
import { count, IMAGE_TYPES, imageError } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import UserAvatar from '../components/UserAvatar';
import FeedList from '../components/FeedList';

// A person's profile picture and their feed posts. Your own profile lets you change the picture.
export default function Profile() {
  const { id } = useParams();
  const { user, updateAvatar } = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);
  const notify = useNotify();

  const profileId = Number(id ?? user?.id);
  const isMe = user?.id === profileId;

  useEffect(() => {
    setProfile(null);
    setError('');
    api.get(`/auth/users/${profileId}`)
      .then((r) => setProfile(r.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load profile'));
  }, [profileId]);

  // Keep the picture in sync after you change your own
  const avatarUrl = isMe ? user.avatarUrl : profile?.avatarUrl;

  const changePicture = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const problem = imageError(file);
    if (problem) return setError(problem);
    setBusy(true);
    setError('');
    try {
      await updateAvatar(file);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not upload the picture');
    } finally {
      setBusy(false);
    }
  };

  const toggleFollow = async () => {
    setBusy(true);
    try {
      const { data } = await api[profile.isFollowing ? 'delete' : 'put'](`/follows/${profileId}`);
      setProfile((p) => ({ ...p, isFollowing: data.isFollowing, followers: p.followers + (data.isFollowing ? 1 : -1) }));
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!profile) {
    return (
      <Container maxWidth="sm" sx={{ py: 4 }}>
        {error ? <Alert severity="error">{error}</Alert> : <Typography>Loading...</Typography>}
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Stack alignItems="center" spacing={1.5} py={2}>
            <Badge
              overlap="circular"
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              badgeContent={
                isMe && (
                  <IconButton
                    size="small"
                    aria-label="Change profile picture"
                    onClick={() => fileInput.current.click()}
                    disabled={busy}
                    sx={{ bgcolor: 'background.paper', border: 1, borderColor: 'divider', '&:hover': { bgcolor: 'background.default' } }}
                  >
                    <PhotoCameraIcon fontSize="small" />
                  </IconButton>
                )
              }
            >
              <UserAvatar name={profile.username} src={avatarUrl} size={128} />
            </Badge>
            <Typography variant="h5">{profile.username}</Typography>
            {profile.bio && <Typography textAlign="center" sx={{ whiteSpace: 'pre-wrap' }}>{profile.bio}</Typography>}
            <Typography variant="body2">
              {count(profile.followers, 'follower')} · {profile.following} following
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </Typography>
            {user && !isMe && (
              <Stack direction="row" spacing={1}>
                <Button variant={profile.isFollowing ? 'outlined' : 'contained'} size="small" onClick={toggleFollow} disabled={busy}>
                  {profile.isFollowing ? 'Unfollow' : 'Follow'}
                </Button>
                <Button component={Link} to={`/messages?user=${profileId}`} variant="outlined" size="small" startIcon={<ChatIcon />}>
                  Message
                </Button>
              </Stack>
            )}
            {isMe && (
              <>
                <Button component={Link} to="/settings" size="small">Edit profile</Button>
                <Button variant="outlined" size="small" onClick={() => fileInput.current.click()} disabled={busy}>
                  {busy ? 'Uploading...' : avatarUrl ? 'Change profile picture' : 'Add profile picture'}
                </Button>
                <input ref={fileInput} type="file" accept={IMAGE_TYPES} hidden onChange={changePicture} />
              </>
            )}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </CardContent>
      </Card>

      <Typography variant="h6" mb={2}>Posts</Typography>
      <FeedList authorId={profileId} showComposer={isMe} emptyText={isMe ? 'You have not posted yet.' : 'No posts yet.'} />
    </Container>
  );
}
