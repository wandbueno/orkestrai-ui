import { getUserDetails, getUser } from '@/utils/auth/queries';
import ListAgents from '@/components/dashboard/agents/ListAgents';
import { redirect } from 'next/navigation';

export default async function AgentsPage() {
  const [user, userDetails] = await Promise.all([
    getUser(),
    getUserDetails()
  ]);

  if (!user) {
    return redirect('/dashboard/signin/password_signin');
  }

  return <ListAgents user={user} userDetails={userDetails} />;
}


