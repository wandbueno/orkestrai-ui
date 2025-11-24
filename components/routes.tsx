// Auth Imports
import { IRoute } from '@/types/types';
import {
  HiOutlineChatBubbleLeftRight,
  HiPencilSquare
} from 'react-icons/hi2';

export const routes: IRoute[] = [
  {
    name: 'Novo Chat',
    path: '/ai-chat',
    icon: (
      <HiPencilSquare className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Chats',
    path: '/ai-chat',
    icon: (
      <HiOutlineChatBubbleLeftRight className="h-4 w-4 text-inherit" />
    ),
    collapse: false,
    isSessionsMenu: true
  }
];
