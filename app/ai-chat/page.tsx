import { getUserDetails, getUser } from '@/utils/auth/queries';

import Chat from '@/components/dashboard/ai-chat';
import { redirect } from 'next/navigation';

export default async function AiChat() {
  const [user, userDetails] = await Promise.all([
    getUser(),
    getUserDetails()
  ]);

  if (!user) {
    return redirect('/dashboard/signin/password_signin');
  }

  return <Chat user={user} userDetails={userDetails} />;
}
