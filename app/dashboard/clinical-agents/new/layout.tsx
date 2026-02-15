import { getUser } from '@/utils/auth/queries';
import { redirect } from 'next/navigation';

export default async function NewClinicalAgentLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/dashboard/clinical-agents');
  }
  return <>{children}</>;
}
