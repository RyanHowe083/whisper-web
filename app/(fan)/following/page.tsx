import { redirect } from "next/navigation";

export default function FollowingCompatibilityRedirect() {
  redirect("/?view=home&feed=following");
}
