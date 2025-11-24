import SessionsList from '@/components/dashboard/sessions';
import { getServerSession } from '@/lib/auth';

export default async function SessionsPage() {
  const session = await getServerSession();
  const user = session?.user || null;
  const userDetails = session?.userDetails || null;

  return <SessionsList user={user} userDetails={userDetails} />;
}

