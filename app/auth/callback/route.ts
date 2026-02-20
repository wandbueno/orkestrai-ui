import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';
import { getUser } from '@/utils/auth/queries';
import { shouldShowDashboardSidebar } from '@/lib/roles';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const user = await getUser();
  const targetPath =
    user && shouldShowDashboardSidebar(user.role) ? '/dashboard' : '/ai-chat';
  return NextResponse.redirect(`${requestUrl.origin}${targetPath}`);
}
