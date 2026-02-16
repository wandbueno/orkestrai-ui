import { getUser } from '@/utils/auth/queries';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { ClinicalAgentForm } from '@/app/dashboard/clinical-agents/new/page';

interface PageProps {
  params: Promise<{ id: string }>;
}

async function getAgent(agentId: string) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;
    if (!token) return null;

    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8001';
    const res = await fetch(`${API_BASE_URL}/api/agents/${agentId}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function EditClinicalAgentPage({ params }: PageProps) {
  const user = await getUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/dashboard/clinical-agents');
  }

  const { id } = await params;
  const agent = await getAgent(id);

  if (!agent) {
    redirect('/dashboard/clinical-agents');
  }

  if (!agent.organization_id && !agent.branch_id) {
    redirect(`/agents/${id}/edit`);
  }

  return (
    <ClinicalAgentForm
      mode="edit"
      agentId={id}
      initialAgent={{
        id: agent.id,
        name: agent.name,
        description: agent.description,
        instruction: agent.instruction,
        model: agent.model,
        tools: agent.tools,
        use_file_search: agent.use_file_search,
        icon: agent.icon,
        categories: agent.categories,
        allowed_roles: agent.allowed_roles,
        organization_id: agent.organization_id,
        branch_id: agent.branch_id,
        vertical: agent.vertical,
      }}
    />
  );
}
