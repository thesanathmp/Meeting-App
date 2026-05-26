export function getFrontendOrigin(): string {
  if (process.env.NEXT_PUBLIC_FRONTEND_URL) {
    return process.env.NEXT_PUBLIC_FRONTEND_URL;
  }
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return '';
}
