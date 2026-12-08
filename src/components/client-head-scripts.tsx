'use client';

import dynamic from 'next/dynamic';

const SwRegister = dynamic(() => import('./head-scripts').then(mod => mod.SwRegister), { ssr: false });
const GoogleAds = dynamic(() => import('./head-scripts').then(mod => mod.GoogleAds), { ssr: false });

export default function ClientHeadScripts() {
  return (
    <>
      <SwRegister />
      <GoogleAds />
    </>
  );
}
