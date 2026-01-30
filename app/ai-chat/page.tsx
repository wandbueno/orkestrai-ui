import { getUser } from '@/utils/auth/queries';
import { cookies } from 'next/headers';
import Chat from '@/components/dashboard/ai-chat';
import { redirect } from 'next/navigation';

export default async function AiChat() {
  // Check if token exists first
  const cookieStore = await cookies();
  const authToken = cookieStore.get('auth_token')?.value;

  // CRITICAL: If no token, redirect to signin immediately
  // This prevents access to cached pages
  if (!authToken) {
    redirect('/signin');
  }

  // Get user (single call)
  const user = await getUser();

  // CRITICAL: If user is null, token is invalid or expired
  // Redirect to API route to clear cookie and prevent stale authentication
  if (!user) {
    redirect(`/api/auth/clear-invalid-token?redirect=/signin`);
  }

  // Prepare userDetails from user (avoid duplicate API call)
  const userDetails = {
    id: user.id,
    name: user.name,
    email: user.email,
    is_active: user.is_active,
    avatar_url: user.avatar_url || null,
    preferences: user.preferences || {},
    role: user.role,
  };

  return <Chat user={user} userDetails={userDetails} />;
}
