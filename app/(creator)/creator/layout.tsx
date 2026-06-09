import StudioSidebar from "@/components/creator/StudioSidebar";

export default function CreatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="studio-layout">
      <StudioSidebar />
      <div className="studio-content">
        {children}
      </div>
    </div>
  );
}

