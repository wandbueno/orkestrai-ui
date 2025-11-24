import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import SettingsContent from '@/components/dashboard/settings/SettingsContent';

async function getUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;

  if (!token) {
    return null;
  }

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8001';

  try {
    const response = await fetch(`${API_BASE_URL}/api/user/profile`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    return response.json();
  } catch (error) {
    console.error('Failed to fetch user:', error);
    return null;
  }
}

export default async function SettingsPage() {
  const userDetails = await getUser();

  if (!userDetails) {
    redirect('/signin/password_signin');
  }

  return <SettingsContent userDetails={userDetails} />;
}
