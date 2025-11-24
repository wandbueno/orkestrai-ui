import SessionsList from '@/components/dashboard/sessions';
import { getUserDetails, getUser } from '@/utils/auth/queries';
import { redirect } from 'next/navigation';

export default async function SessionsPage() {
  const [user, userDetails] = await Promise.all([
    getUser(),
    getUserDetails()
  ]);

  if (!user) {
    return redirect('/dashboard/signin/password_signin');
  }

  return <SessionsList user={user} userDetails={userDetails} />;
}

