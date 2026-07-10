"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CreatorProfilePage() {
  const router = useRouter();
  useEffect(() => { router.replace("/creator/posts"); }, [router]);
  return null;
}
