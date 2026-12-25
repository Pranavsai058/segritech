/**
 * AnalyticsTracker
 * Drop inside <BrowserRouter> just like <TitleManager />.
 * Silently tracks page views on every route change + registers
 * a global click listener once.  Returns nothing to the DOM.
 */
import { useEffect } from 'react';
import { useAnalytics, initClickTracker } from '../hooks/useVisitLog';

export default function AnalyticsTracker() {
  // Fires on every React Router navigation
  useAnalytics();

  // Register the global click listener exactly once
  useEffect(() => {
    initClickTracker();
  }, []);

  return null;
}