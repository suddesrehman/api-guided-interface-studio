import { Link } from "@tanstack/react-router";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { assetUrl } from "@/lib/api";
import { idOf, initials } from "@/lib/format";
import type { PublicUser } from "@/lib/types";

export function UserRow({ user }: { user: PublicUser }) {
  return (
    <Link to="/users/$id" params={{ id: idOf(user) }} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl p-1 hover:bg-muted">
      <Avatar className="size-11 shrink-0">
        <AvatarImage src={assetUrl(user.profilePicture)} alt="" />
        <AvatarFallback>{initials(user.name)}</AvatarFallback>
      </Avatar>
      <span className="min-w-0">
        <span className="block truncate font-medium">{user.name}</span>
        <span className="block truncate text-xs text-muted-foreground">
          @{user.username} · {user.followersCount ?? 0} followers
        </span>
      </span>
    </Link>
  );
}
