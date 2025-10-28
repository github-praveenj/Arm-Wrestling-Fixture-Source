// src/app/seed-viewer/[count]/page.tsx
import React from "react";
import SeedViewer from "./SeedViewer";
interface PageProps {
  params: Promise<{ count: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}
export default async function Page({ params, searchParams }: PageProps) {
  const resolvedParams = await params;
  const count = parseInt(resolvedParams.count, 10);
  return <SeedViewer count={count} />;
}
