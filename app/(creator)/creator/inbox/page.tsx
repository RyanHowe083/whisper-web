import { redirect } from "next/navigation";

export default function CreatorInboxRedirect() {
  redirect("/?view=inbox&tab=private");
}
