// Auth Imports
import { IRoute } from '@/types/types';
import {
  ChatBubbleLeftIcon,
  PencilSquareIcon,
  BookOpenIcon,
  FolderIcon,
  SparklesIcon,
  Squares2X2Icon,
  UsersIcon,
  BuildingOfficeIcon,
  ChartPieIcon,
  ClipboardDocumentListIcon,
  UserGroupIcon as UserGroupOutlineIcon,
  IdentificationIcon,
  CalendarDaysIcon
} from '@heroicons/react/24/outline';

export const routes: IRoute[] = [
  {
    name: 'Dashboard',
    path: '/dashboard',
    icon: (
      <Squares2X2Icon className="h-4 w-4 text-inherit" />
    ),
    collapse: false,
    role: 'ADMIN'
  },
  {
    name: 'Novo Chat',
    path: '/ai-chat',
    icon: (
      <PencilSquareIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Agentes',
    path: '/agents',
    icon: (
      <SparklesIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Biblioteca',
    path: '/library',
    icon: (
      <BookOpenIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Arquivos',
    path: '/files',
    icon: (
      <FolderIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Chats',
    path: '/ai-chat',
    icon: (
      <ChatBubbleLeftIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false,
    isSessionsMenu: true
  }
];

export const dashboardRoutes: IRoute[] = [
  {
    name: 'Dashboard',
    path: '/dashboard',
    icon: (
      <Squares2X2Icon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Agentes da Organização',
    path: '/dashboard/clinical-agents',
    icon: (
      <UserGroupOutlineIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Organização',
    path: '/dashboard/organization',
    icon: (
      <BuildingOfficeIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false,
    role: 'ADMIN'
  },
  {
    name: 'Usuários',
    path: '/dashboard/users',
    icon: (
      <UsersIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false,
    role: 'ADMIN'
  },
  {
    name: 'Pacientes',
    path: '/dashboard/patients',
    icon: (
      <IdentificationIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Agenda',
    path: '/dashboard/schedule',
    icon: (
      <CalendarDaysIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Métricas',
    path: '/dashboard/metrics',
    icon: (
      <ChartPieIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Logs',
    path: '/dashboard/logs',
    icon: (
      <ClipboardDocumentListIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false,
    role: 'ADMIN'
  }
];
