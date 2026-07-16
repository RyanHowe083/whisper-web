export default function StagingBanner() {
  const staging = process.env.DEPLOYMENT_ENV === "staging" || process.env.NEXT_PUBLIC_DEPLOYMENT_ENV === "staging";
  if (!staging) return null;
  return <div className="staging-banner" role="status">Whisper staging · Test data only · Not production</div>;
}
