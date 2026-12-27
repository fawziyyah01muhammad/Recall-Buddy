import { useState } from 'react';
import { AVATAR_IMAGES, AvatarKey, getInitials } from '../data/contacts';

interface AvatarProps {
  name: string;
  avatarKey: AvatarKey;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-10 h-10 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-24 h-24 text-2xl',
};

export function Avatar({ name, avatarKey, size = 'md', className = '' }: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = avatarKey !== 'initials' ? AVATAR_IMAGES[avatarKey] : null;
  const showImage = Boolean(src && !imgFailed);

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-full overflow-hidden bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {showImage ? (
        <img
          src={src!}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="font-headline font-semibold tracking-tight">
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}
