import { getSessionUuid } from './api.js';

const GA_MEASUREMENT_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();
const CONSENT_STORAGE_KEY = 'plumb_ga_consent_v1'; // 'granted' | 'denied'

let gaInitialized = false;

export function isGaConfigured() {
  return Boolean(GA_MEASUREMENT_ID);
}

export function getGaConsent() {
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null;
  }
}

function ensureGtagLoaded() {
  if (!GA_MEASUREMENT_ID || gaInitialized || typeof window === 'undefined') return;
  gaInitialized = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };

  const savedConsent = getGaConsent();
  window.gtag('consent', 'default', {
    analytics_storage: savedConsent === 'granted' ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });

  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, {
    send_page_view: false, // We send structured page_view explicitly
    anonymize_ip: true,
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
  document.head.appendChild(script);
}

export function initAnalytics() {
  if (GA_MEASUREMENT_ID && getGaConsent() === 'granted') {
    ensureGtagLoaded();
  }
}

export function setGaConsent(status) {
  const normalized = status === 'granted' ? 'granted' : 'denied';
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, normalized);
  } catch {
    // ignore
  }
  if (!GA_MEASUREMENT_ID) return;

  if (normalized === 'granted') {
    ensureGtagLoaded();
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
    }
  } else if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('consent', 'update', { analytics_storage: 'denied' });
  }
}

function detectDeviceType() {
  if (typeof window === 'undefined') return 'unknown';
  return window.innerWidth < 768 ? 'mobile' : 'desktop';
}

function getSafeReferrerHost() {
  try {
    if (!document.referrer) return null;
    const url = new URL(document.referrer);
    if (url.origin === window.location.origin) return null;
    return url.hostname;
  } catch {
    return null;
  }
}

/**
 * Dual-pipeline non-blocking event tracker:
 * 1. Always records anonymous, cookieless telemetry in PLUMB's SQLite backend.
 * 2. If VITE_GA_MEASUREMENT_ID is configured and consented, forwards to Google Analytics 4.
 */
export function trackEvent(eventName, { puzzleDate = null, roundId = null, meta = null } = {}) {
  try {
    const deviceType = detectDeviceType();
    const payload = {
      event_name: eventName,
      session_uuid: getSessionUuid(),
      puzzle_date: puzzleDate,
      round_id: roundId,
      device_type: deviceType,
      referrer: getSafeReferrerHost(),
      meta,
    };

    // 1. Self-hosted cookieless backend
    fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});

    // 2. Optional Google Analytics 4 bridge
    if (
      GA_MEASUREMENT_ID &&
      getGaConsent() === 'granted' &&
      typeof window !== 'undefined' &&
      typeof window.gtag === 'function'
    ) {
      window.gtag('event', eventName, {
        puzzle_date: puzzleDate || undefined,
        round_id: roundId || undefined,
        device_type: deviceType,
        ...(meta || {}),
      });
    }
  } catch {
    // Silent fail: analytics must never disrupt gameplay
  }
}

export async function fetchAnalyticsSummary(days = 14, token = '') {
  const params = new URLSearchParams({ days: String(days) });
  if (token) params.set('token', token);
  const res = await fetch(`/api/analytics/summary?${params.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Não foi possível carregar os dados de analytics.');
  }
  return res.json();
}
