(() => {
  'use strict';

  const settings = document.querySelector('[data-site-analytics]');
  if (!settings) return;

  const allowlistedPaths = new Set([
    '/', '/index.html', '/begin-here.html', '/get-involved.html',
    '/one-light-each-month.html', '/why-we-exist.html'
  ]);
  const productionOrigin = 'https://leaveonelighton.org';
  const preferenceKey = 'lolo-site-analytics-v1';
  const enable = settings.querySelector('[data-analytics-enable]');
  const disable = settings.querySelector('[data-analytics-disable]');
  const status = settings.querySelector('[data-analytics-status]');
  const privacySignal = navigator.globalPrivacyControl === true ||
    navigator.doNotTrack === '1' || window.doNotTrack === '1';
  let loading = false;
  let sent = false;
  let disabledForPage = false;

  function readChoice() {
    if (disabledForPage) return 'off';
    try { return localStorage.getItem(preferenceKey); }
    catch { return null; }
  }

  function saveChoice(value) {
    try {
      localStorage.setItem(preferenceKey, value);
      return true;
    } catch {
      return false;
    }
  }

  function safePageContext() {
    if (location.origin !== productionOrigin || !allowlistedPaths.has(location.pathname) ||
        location.search || location.hash) return false;

    if (!document.referrer) return true;
    try {
      const referrer = new URL(document.referrer);
      if (referrer.search || referrer.hash) return false;
      if (referrer.origin === productionOrigin) return allowlistedPaths.has(referrer.pathname);
      return (referrer.protocol === 'https:' || referrer.protocol === 'http:') &&
        referrer.pathname === '/' && !referrer.username && !referrer.password;
    } catch {
      return false;
    }
  }

  function track() {
    if (loading || sent || privacySignal || readChoice() !== 'on' || !safePageContext()) return;
    if (window.beTracker || document.querySelector('script[src="https://tracker.metricool.com/resources/be.js"]')) return;

    loading = true;
    const script = document.createElement('script');
    script.src = 'https://tracker.metricool.com/resources/be.js';
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.onload = () => {
      if (sent || readChoice() !== 'on' || !safePageContext() || typeof window.beTracker?.t !== 'function') return;
      sent = true;
      window.beTracker.t({hash: '791a4eec5c20b22f4c58d8011a91778e'});
    };
    document.head.appendChild(script);
  }

  function update(message) {
    enable.setAttribute('aria-pressed', String(!privacySignal && readChoice() === 'on'));
    disable.setAttribute('aria-pressed', String(privacySignal || readChoice() !== 'on'));
    status.textContent = message || (privacySignal ? 'Analytics is off because your browser sends a privacy signal.' :
      readChoice() === 'on' ? 'Optional analytics is on.' : 'Optional analytics is off.');
  }

  settings.hidden = false;
  enable.disabled = privacySignal;
  enable.addEventListener('click', () => {
    if (privacySignal) return;
    if (saveChoice('on')) {
      disabledForPage = false;
      update();
      track();
    } else update('This browser could not save your choice. Analytics remains off.');
  });
  disable.addEventListener('click', () => {
    disabledForPage = true;
    if (saveChoice('off')) update();
    else {
      try { localStorage.removeItem(preferenceKey); }
      catch { /* This page still honors the choice. */ }
      update('Analytics is off for this page. Your browser could not save this choice.');
    }
  });
  update();
  track();
})();
