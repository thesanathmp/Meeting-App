import MeetingPageClient from './MeetingPageClient';

export async function generateStaticParams() {
  // Returns a placeholder id so that Next.js static export build compiles successfully.
  return [{ id: 'room' }];
}

export default function MeetingPage() {
  return <MeetingPageClient />;
}
