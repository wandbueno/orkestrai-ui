import { getUserDetails, getUser } from '@/utils/auth/queries';
import FileManager from '@/components/dashboard/files/FileManager';
import { redirect } from 'next/navigation';

export default async function FilesPage() {
  const [user, userDetails] = await Promise.all([
    getUser(),
    getUserDetails()
  ]);

  if (!user) {
    return redirect('/signin');
  }

  return <FileManager user={user} userDetails={userDetails} />;
}
