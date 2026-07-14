import AppHeader from "@/components/AppHeader";
import HostNav from "@/components/host/HostNav";

export default function HostLayout({ children }: { children: React.ReactNode }) {
  return <><AppHeader /><div className="host-shell"><header className="host-shell-header"><div><span>Creator tools</span><h1>Studio</h1><p>Shape live moments into lasting posts and clips.</p></div><HostNav /></header>{children}</div></>;
}
