import PublicAnswerPage from "@/components/public/PublicAnswerPage";

export default async function Page({ params }: { params: Promise<{ answerId: string }> }) {
  const { answerId } = await params;
  return <PublicAnswerPage answerId={answerId} />;
}
