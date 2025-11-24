import { getUserDetails, getUser } from '@/utils/auth/queries';
import CreateAgent from '@/components/dashboard/agents/CreateAgent';
import { redirect } from 'next/navigation';

export default async function NewAgentPage() {
  const [user, userDetails] = await Promise.all([
    getUser(),
    getUserDetails()
  ]);

  if (!user) {
    return redirect('/dashboard/signin/password_signin');
  }

  return <CreateAgent user={user} userDetails={userDetails} />;
}


