export default function SignalInboxSkeleton() {
  return <div className="signal-skeleton-list" aria-label="Loading Signal Inbox" role="status">{Array.from({ length: 3 }, (_, index) => <div key={index} className="signal-skeleton card"><span /><span /><span /></div>)}</div>;
}
