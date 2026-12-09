'use client';

import { useEffect } from 'react';

/**
 * Regista o Service Worker após a hidratação.
 */
export function SwRegister() {
  useEffect(() => {
    const script = document.createElement('script');
    script.id = 'sw-register';
    script.src = '/js/sw-register.js';
    script.defer = true;
    document.head.appendChild(script);
  }, []);
  return null;
}

/**
 * Script oficial do Google Ads (mantido intacto: client ID e atributos).
 */
export function GoogleAds() {
  useEffect(() => {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src =
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9283668518139905';
    document.head.appendChild(script);
  }, []);
  return null;
}
