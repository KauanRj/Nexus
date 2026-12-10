import {
  AppWindow,
  Archive,
  BarChart3,
  BookOpenText,
  CalendarDays,
  CheckSquare,
  Clock3,
  FolderKanban,
  GraduationCap,
  Inbox,
  Settings2,
  StickyNote,
  Sun,
  Tags,
  Target,
  type LucideIcon,
} from 'lucide-react'

export type NavigationCategory =
  | 'Funcionalidades'
  | 'Produtividade'
  | 'Organização'
  | 'Biblioteca'
  | 'Configurações'

export interface NavigationMenuItem {
  label: string
  description: string
  icon: LucideIcon
  badge?: string
}

export interface NavigationMenuGroup {
  title: string
  items: NavigationMenuItem[]
}

export const navigationCategories: { label: NavigationCategory; icon: LucideIcon }[] = [
  { label: 'Funcionalidades', icon: AppWindow },
  { label: 'Produtividade', icon: Sun },
  { label: 'Organização', icon: GraduationCap },
  { label: 'Biblioteca', icon: BookOpenText },
  { label: 'Configurações', icon: Settings2 },
]

export const navigationMenuGroups: Record<NavigationCategory, NavigationMenuGroup[]> = {
  Funcionalidades: [{
    title: 'SEU ESPAÇO',
    items: [
      { label: 'Visão geral', description: 'Visualize um resumo do seu espaço pessoal.', icon: AppWindow },
      { label: 'Painel de controle', description: 'Acompanhe suas principais atividades.', icon: BarChart3 },
    ],
  }],
  Produtividade: [
    {
      title: 'ROTINA E EXECUÇÃO',
      items: [
        { label: 'Inbox', description: 'Centralize ideias e pendências.', icon: Inbox, badge: '7' },
        { label: 'Agenda', description: 'Organize seus compromissos.', icon: CalendarDays },
        { label: 'Tarefas', description: 'Gerencie suas atividades diárias.', icon: CheckSquare },
      ],
    },
    {
      title: 'ACOMPANHAMENTO',
      items: [
        { label: 'Hábitos', description: 'Acompanhe sua evolução diária.', icon: Target },
        { label: 'Foco', description: 'Gerencie seu tempo e concentração.', icon: Clock3 },
      ],
    },
  ],
  Organização: [{
    title: 'PLANEJAMENTO',
    items: [
      { label: 'Projetos', description: 'Organize seus projetos e objetivos.', icon: FolderKanban },
      { label: 'Categorias', description: 'Classifique e organize seus conteúdos.', icon: Tags },
    ],
  }],
  Biblioteca: [{
    title: 'CONHECIMENTO',
    items: [
      { label: 'Anotações', description: 'Registre e organize suas ideias.', icon: StickyNote },
      { label: 'Materiais salvos', description: 'Acesse seus conteúdos favoritos.', icon: Archive },
      { label: 'Estudos', description: 'Organize seus materiais de estudo.', icon: GraduationCap },
    ],
  }],
  Configurações: [{
    title: 'PERSONALIZAÇÃO',
    items: [
      { label: 'Preferências', description: 'Personalize seu espaço de trabalho.', icon: Settings2 },
      { label: 'Aparência', description: 'Configure o visual do NEXUS.', icon: Sun },
    ],
  }],
}
