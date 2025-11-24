import { getUser } from '@/utils/auth/queries';
import { redirect } from 'next/navigation';

export default async function Dashboard() {
  const user = await getUser();

  if (!user) {
    return redirect('/dashboard/signin/password_signin');
  } else {
    redirect('/dashboard/main');
  }
}
