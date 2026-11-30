/**
 * Utility for formatting ISO timestamps to human-readable relative time
 */
export function formatRelativeTime(isoString?: string | null): string {
  if (!isoString) return '';
  const timestamp = new Date(isoString).getTime();
  if (isNaN(timestamp)) return '';

  const now = Date.now();
  const diffMs = Math.max(0, now - timestamp);
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
