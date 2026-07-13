import { redirect } from "next/navigation";

export default function CreatorPublicAnswersRedirect() {
  redirect("/?view=profile");
}
