import React from 'react';
import SeedPage from './SeedPage';

interface PageProps {
  params: Promise<{ count: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function Page({
  params,
  searchParams,
}: PageProps) {
  const resolvedParams = await params;
  const count = parseInt(resolvedParams.count, 10);

  return <SeedPage count={count} />;
}
