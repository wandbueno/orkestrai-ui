import { getUserDetails, getUser } from '@/utils/auth/queries';
import ListPublicAgents from '@/components/dashboard/library/ListPublicAgents';
import { redirect } from 'next/navigation';

export default async function LibraryPage() {
  const [user, userDetails] = await Promise.all([
    getUser(),
    getUserDetails()
  ]);

  if (!user) {
    return redirect('/signin');
  }

  return <ListPublicAgents user={user} userDetails={userDetails} />;
}

