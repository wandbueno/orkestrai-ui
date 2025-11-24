import Main from '@/components/dashboard/main';
import { redirect } from 'next/navigation';
import { getUserDetails, getUser } from '@/utils/auth/queries';

export default async function Account() {
  const [user, userDetails] = await Promise.all([
    getUser(),
    getUserDetails()
  ]);

  if (!user) {
    return redirect('/dashboard/signin/password_signin');
  }

  return <Main user={user} userDetails={userDetails} />;
}
