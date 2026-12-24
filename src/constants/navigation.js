import {
  LayoutDashboard,
  Users,
  Target,
  FolderKanban,
  CheckSquare,
  ShieldCheck,
  FileText,
  FileSignature,
  Receipt,
  CreditCard,
  FolderOpen,
  MessageSquare,
  CalendarDays,
  Wallet,
  Briefcase,
  Settings,
} from 'lucide-react';

export const NAV_GROUPS = [
  {
    group: 'Overview',
    items: [
      { label: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['Admin', 'Manager', 'Developer', 'Staff'] },
    ],
  },
  {
    group: 'Agency Management',
    items: [
      { label: 'Clients', path: '/clients', icon: Users, roles: ['Admin', 'Manager'] },
      { label: 'Leads', path: '/leads', icon: Target, roles: ['Admin', 'Manager'] },
      { label: 'Projects', path: '/projects', icon: FolderKanban, roles: ['Admin', 'Manager', 'Developer', 'Staff'] },
      { label: 'Tasks', path: '/tasks', icon: CheckSquare, roles: ['Admin', 'Manager', 'Developer', 'Staff'] },
    ],
  },
  {
    group: 'Business Operations',
    items: [
      { label: 'Client Portal', path: '/client-portal', icon: ShieldCheck, roles: ['Admin', 'Manager', 'Client'] },
      { label: 'Proposals', path: '/proposals', icon: FileText, roles: ['Admin', 'Manager'] },
      { label: 'Contracts', path: '/contracts', icon: FileSignature, roles: ['Admin', 'Manager'] },
      { label: 'Invoices', path: '/invoices', icon: Receipt, roles: ['Admin', 'Manager'] },
      { label: 'Payments', path: '/payments', icon: CreditCard, roles: ['Admin', 'Manager'] },
      { label: 'Files', path: '/files', icon: FolderOpen, roles: ['Admin', 'Manager', 'Developer', 'Staff'] },
      { label: 'Communication', path: '/communication', icon: MessageSquare, roles: ['Admin', 'Manager', 'Developer', 'Staff'] },
      { label: 'Calendar', path: '/calendar', icon: CalendarDays, roles: ['Admin', 'Manager', 'Developer', 'Staff'] },
    ],
  },
  {
    group: 'Agency Growth',
    items: [
      { label: 'Expenses', path: '/expenses', icon: Wallet, roles: ['Admin'] },
      { label: 'Portfolio', path: '/portfolio', icon: Briefcase, roles: ['Admin', 'Manager', 'Developer', 'Staff'] },
    ],
  },
  {
    group: 'System',
    items: [
      { label: 'Settings', path: '/settings', icon: Settings, roles: ['Admin'] },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.group }))
);
