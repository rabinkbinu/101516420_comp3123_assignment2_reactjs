import { useEffect, useState } from 'react';
import Avatar from '@mui/material/Avatar';
import { resolveImageUrl } from '../utils/format';

export const PLACEHOLDER_AVATAR = '/placeholder-avatar.svg';

/** Shows the stored profile picture, or a placeholder when there is none (or it fails to load). */
export default function EmployeeAvatar({ path, name, size = 40, src, sx }) {
  const resolved = src || resolveImageUrl(path) || PLACEHOLDER_AVATAR;
  const [imgSrc, setImgSrc] = useState(resolved);

  useEffect(() => setImgSrc(resolved), [resolved]);

  return (
    <Avatar
      src={imgSrc}
      alt={name ? `Profile picture of ${name}` : 'Profile picture'}
      imgProps={{ onError: () => setImgSrc(PLACEHOLDER_AVATAR), loading: 'lazy' }}
      sx={{ width: size, height: size, bgcolor: 'divider', ...sx }}
    />
  );
}
