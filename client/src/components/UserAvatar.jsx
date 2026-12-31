import { Avatar } from '@mui/material';
import { fileUrl } from '../api';

// Profile picture, or the first letter of the name when there is no picture
export default function UserAvatar({ name = '', src, size = 40, sx, ...props }) {
  return (
    <Avatar
      src={fileUrl(src)}
      alt={name}
      sx={{ width: size, height: size, fontSize: size * 0.45, bgcolor: 'primary.main', ...sx }}
      {...props}
    >
      {name[0]?.toUpperCase()}
    </Avatar>
  );
}
