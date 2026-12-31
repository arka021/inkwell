import { useState } from 'react';
import { Button } from '@mui/material';
import api, { errorMessage } from '../api';
import { useNotify } from '../context/NotifyContext';

export default function FollowButton({ userId, isFollowing, onChange }) {
  const notify = useNotify();
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      const { data } = await api[isFollowing ? 'delete' : 'put'](`/follows/${userId}`);
      onChange(data.isFollowing);
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant={isFollowing ? 'outlined' : 'contained'} size="small" onClick={toggle} disabled={busy}>
      {isFollowing ? 'Unfollow' : 'Follow'}
    </Button>
  );
}
