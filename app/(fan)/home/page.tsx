import { redirect } from "next/navigation";

export default function HomeCompatibilityRedirect() {
  redirect("/?view=home");
}
