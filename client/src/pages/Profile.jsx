import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Container, Card, CardContent, Stack, Typography, Button, Alert, Badge, IconButton, Dialog, DialogContent, DialogTitle, Tab, Tabs } from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import api from '../api';
import { count, IMAGE_TYPES, imageError } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import UserAvatar from '../components/UserAvatar';
import FeedList from '../components/FeedList';
import FollowButton from '../components/FollowButton';
import PeopleList from '../components/PeopleList';
import StoryList from '../components/StoryList';

// A person's profile, feed posts and stories. Your own profile lets you change the picture.
export default function Profile() {
  const { id } = useParams();
  const { user, updateAvatar } = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('posts');
  const [storyPage, setStoryPage] = useState(1);
  const [people, setPeople] = useState(null); // 'followers' or 'following' while the list is open
  const fileInput = useRef(null);

  const profileId = Number(id ?? user?.id);
  const isMe = user?.id === profileId;

  useEffect(() => {
    setProfile(null);
    setPeople(null);
    setStoryPage(1);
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
            <Stack direction="row">
              <Button size="small" color="inherit" onClick={() => setPeople('followers')}>{count(profile.followers, 'follower')}</Button>
              <Button size="small" color="inherit" onClick={() => setPeople('following')}>{profile.following} following</Button>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </Typography>
            {user && !isMe && (
              <Stack direction="row" spacing={1}>
                <FollowButton
                  userId={profileId}
                  isFollowing={profile.isFollowing}
                  onChange={(isFollowing) => setProfile((p) => ({ ...p, isFollowing, followers: p.followers + (isFollowing ? 1 : -1) }))}
                />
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

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Tab value="posts" label="Posts" />
        <Tab value="stories" label="Stories" />
      </Tabs>
      {tab === 'posts' ? (
        <FeedList authorId={profileId} showComposer={isMe} emptyText={isMe ? 'You have not posted yet.' : 'No posts yet.'} />
      ) : (
        <StoryList author={profileId} page={storyPage} onPage={setStoryPage} emptyTitle="No stories yet" />
      )}

      <Dialog open={!!people} onClose={() => setPeople(null)} fullWidth maxWidth="xs">
        <DialogTitle>{people === 'followers' ? 'Followers' : 'Following'}</DialogTitle>
        <DialogContent>
          {people && <PeopleList path={`/auth/users/${profileId}/${people}`} emptyText="No one yet" onOpen={() => setPeople(null)} />}
        </DialogContent>
      </Dialog>
    </Container>
  );
}
