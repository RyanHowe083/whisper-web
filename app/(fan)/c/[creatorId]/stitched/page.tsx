import { redirect } from "next/navigation";

export default async function PublicAnswersCompatibilityRedirect({
  params,
}: {
  params: Promise<{ creatorId: string }>;
}) {
  const { creatorId } = await params;
  redirect(`/c/${encodeURIComponent(creatorId)}`);
}
