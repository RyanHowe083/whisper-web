import { Repeat2 } from "lucide-react";
import Link from "next/link";
import AvatarDisplay from "@/components/AvatarDisplay";

interface Props {
  creatorId: string;
  displayName: string;
  avatarUrl?: string | null;
  repostedAt: string;
}

export default function RepostAttribution({ creatorId, displayName, avatarUrl, repostedAt }: Props) {
  return <div className="repost-attribution">
    <Repeat2 />
    <Link href={`/c/${encodeURIComponent(creatorId)}`}>
      <AvatarDisplay name={displayName} avatarUrl={avatarUrl} size={28} borderRadius="50%" />
      <strong>{displayName}</strong>
    </Link>
    <span>reposted</span>
    <time dateTime={repostedAt}>{new Date(repostedAt).toLocaleDateString()}</time>
  </div>;
}
