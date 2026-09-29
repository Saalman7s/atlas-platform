'use client';

import { Eye, Heart, Mails } from 'lucide-react';
import { cn } from '@/lib/utils';

interface IPostStatsProps {
  likes: number;
  comments: number;
  views: number;
  className?: string;
  iconSize?: number;
}

const PostStats = ({
  likes,
  comments,
  views,
  className,
  iconSize = 16,
}: IPostStatsProps) => {
  return (
    <div className={cn('flex gap-2 items-center', className)}>
      <div className="flex gap-1 items-center">
        <Heart size={iconSize} className="text-muted-foreground" />
        <span className="text-xs text-foreground font-medium">{likes}</span>
      </div>
      <div className="flex gap-1 items-center">
        <Mails size={iconSize} className="text-muted-foreground" />
        <span className="text-xs text-foreground font-medium">{comments}</span>
      </div>
      <div className="flex gap-1 items-center">
        <Eye size={iconSize} className="text-muted-foreground" />
        <span className="text-xs text-foreground font-medium">{views}</span>
      </div>
    </div>
  );
};

export { PostStats };
