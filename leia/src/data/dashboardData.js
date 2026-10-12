import {
  FileSearch,
  ShieldCheck,
  Clock3,
  AlertTriangle,
} from 'lucide-react'

export const stats = [
  {
    title: 'Documentos analisados',
    value: '1.284',
    change: '+12,8%',
    description: 'vs. período anterior',
    icon: FileSearch,
    color: 'blue',
  },
  {
    title: 'Verificações concluídas',
    value: '1.102',
    change: '+8,2%',
    description: 'vs. período anterior',
    icon: ShieldCheck,
    color: 'emerald',
  },
  {
    title: 'Em análise',
    value: '86',
    change: '12 urgentes',
    description: 'aguardam verificação',
    icon: Clock3,
    color: 'amber',
    trend: 'down',
  },
  {
    title: 'Divergências detetadas',
    value: '96',
    change: 'Requer atenção',
    description: 'documentos sinalizados',
    icon: AlertTriangle,
    color: 'violet',
  },
]

export const documents = [
  {
    id: 'DOC-2026-001',
    name: 'Bilhete de Identidade',
    owner: 'João Manuel',
    date: '12 Out, 09:42',
    status: 'Concluído',
    type: 'success',
  },
  {
    id: 'DOC-2026-002',
    name: 'Certificado académico',
    owner: 'Maria António',
    date: '12 Out, 09:35',
    status: 'Em análise',
    type: 'pending',
  },
  {
    id: 'DOC-2026-003',
    name: 'Bilhete de Identidade',
    owner: 'Pedro Miguel',
    date: '12 Out, 09:18',
    status: 'Requer revisão',
    type: 'review',
  },
  {
    id: 'DOC-2026-004',
    name: 'Comprovativo de residência',
    owner: 'Ana José',
    date: '12 Out, 08:56',
    status: 'Concluído',
    type: 'success',
  },
]

export const activityData = [
  { day: 'Seg', documents: 42, verified: 35 },
  { day: 'Ter', documents: 58, verified: 49 },
  { day: 'Qua', documents: 47, verified: 41 },
  { day: 'Qui', documents: 76, verified: 65 },
  { day: 'Sex', documents: 63, verified: 56 },
  { day: 'Sáb', documents: 88, verified: 77 },
  { day: 'Dom', documents: 72, verified: 64 },
]