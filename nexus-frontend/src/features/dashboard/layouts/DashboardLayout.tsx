
import { useState } from 'react'
import {
  AppWindow,
  Sun,
  GraduationCap,
  BookOpenText,
  Settings2,
  Inbox,
  CalendarDays,
  CheckSquare,
  StickyNote,
  FolderKanban,
  Target,
  Clock3,
  Archive,
  Tags,
  BarChart3,
  Search,
  Plus,
  ChevronDown,
  CircleCheck,
  GitBranch,
  type LucideIcon,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Outlet } from 'react-router-dom'

type Category =
  | 'Funcionalidades'
  | 'Produtividade'
  | 'Organização'
  | 'Biblioteca'
  | 'Configurações'

interface MenuItem {
  label: string
  description: string
  icon: LucideIcon
  badge?: string
}

interface MenuGroup {
  title: string
  items: MenuItem[]
}


const menuGroups: Record<Category, MenuGroup[]> = {
  Funcionalidades: [
    {
      title: 'SEU ESPAÇO',
      items: [
        {
          label: 'Visão geral',
          description: 'Visualize um resumo do seu espaço pessoal.',
          icon: AppWindow,
        },
        {
          label: 'Painel de controle',
          description: 'Acompanhe suas principais atividades.',
          icon: BarChart3,
        },
      ],
    },
  ],

  Produtividade: [
    {
      title: 'ROTINA E EXECUÇÃO',
      items: [
        {
          label: 'Inbox',
          description: 'Centralize ideias e pendências.',
          icon: Inbox,
          badge: '7',
        },
        {
          label: 'Agenda',
          description: 'Organize seus compromissos.',
          icon: CalendarDays,
        },
        {
          label: 'Tarefas',
          description: 'Gerencie suas atividades diárias.',
          icon: CheckSquare,
        },
      ],
    },
    {
      title: 'ACOMPANHAMENTO',
      items: [
        {
          label: 'Hábitos',
          description: 'Acompanhe sua evolução diária.',
          icon: Target,
        },
        {
          label: 'Foco',
          description: 'Gerencie seu tempo e concentração.',
          icon: Clock3,
        },
      ],
    },
  ],

  Organização: [
    {
      title: 'PLANEJAMENTO',
      items: [
        {
          label: 'Projetos',
          description: 'Organize seus projetos e objetivos.',
          icon: FolderKanban,
        },
        {
          label: 'Categorias',
          description: 'Classifique e organize seus conteúdos.',
          icon: Tags,
        },
      ],
    },
  ],

  Biblioteca: [
    {
      title: 'CONHECIMENTO',
      items: [
        {
          label: 'Anotações',
          description: 'Registre e organize suas ideias.',
          icon: StickyNote,
        },
        {
          label: 'Materiais salvos',
          description: 'Acesse seus conteúdos favoritos.',
          icon: Archive,
        },
        {
          label: 'Estudos',
          description: 'Organize seus materiais de estudo.',
          icon: GraduationCap,
        },
      ],
    },
  ],

  Configurações: [
    {
      title: 'PERSONALIZAÇÃO',
      items: [
        {
          label: 'Preferências',
          description: 'Personalize seu espaço de trabalho.',
          icon: Settings2,
        },
        {
          label: 'Aparência',
          description: 'Configure o visual do NEXUS.',
          icon: Sun,
        },
      ],
    },
  ],
}


const categories: { label: Category; icon: LucideIcon }[] = [
  { label: 'Funcionalidades', icon: AppWindow },
  { label: 'Produtividade', icon: Sun },
  { label: 'Organização', icon: GraduationCap },
  { label: 'Biblioteca', icon: BookOpenText },
  { label: 'Configurações', icon: Settings2 },
]

function DashboardLayout() {
  const [activeMenu, setActiveMenu] = useState<Category | null>(null)
  const [search, setSearch] = useState('')
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false)

  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'

  const formattedDate = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div
      className="min-h-screen bg-background text-foreground"
      onClick={() => setActiveMenu(null)}
    >
      {/* Navegação principal */}
      <header
        className="sticky top-0 z-50 border-b border-border bg-surface"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex min-h-[72px] items-center justify-between gap-4 px-6">
          {/* Logo */}
          <div className="flex shrink-0 items-center gap-3">
            <GitBranch size={25} className="text-primary" />

            <span className="font-heading text-xl font-bold tracking-tight">
              Nexus
            </span>
          </div>

          {/* Categorias */}
          <nav className="flex flex-1 items-center gap-2 overflow-visible px-2">
            {categories.map(({ label, icon: Icon }) => {
              const isActive = activeMenu === label

              return (
                <div key={label} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveMenu((current) =>
                        current === label ? null : label,
                      )
                    }
                    className={`flex h-[42px] items-center gap-2 rounded-[10px] border px-3 text-[13px] font-semibold transition-all duration-200 ${
                      isActive
                        ? 'border-primary bg-primary/10 text-foreground shadow-[0_0_12px_rgba(16,185,129,0.06)]'
                        : 'border-[#303030] bg-[#171717] text-[#C4C4C4] hover:border-[#404040] hover:bg-[#202020] hover:text-foreground'
                    }`}
                  >
                    <Icon
                      size={16}
                      className={isActive ? 'text-primary' : 'text-muted'}
                    />

                    {label}

                    <ChevronDown
                      size={13}
                      className={`text-subtle transition-transform duration-200 ${
                        isActive ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {/* Mega menu flutuante */}
                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.98 }}
                        transition={{ duration: 0.18 }}
                        className="absolute left-0 top-full z-[60] mt-3 w-[340px] max-w-[calc(100vw-32px)] rounded-2xl border border-border bg-surface p-5 shadow-2xl max-h-[calc(100vh-90px)] overflow-y-auto"
                      >
                        {menuGroups[label].map((group) => (
                          <div key={group.title} className="mb-5 last:mb-0">
                            <p className="mb-3 text-[10px] font-bold tracking-widest text-subtle">
                              {group.title}
                            </p>

                           
                            <div className="grid grid-cols-2 gap-2">
                              {group.items.map((item) => {
                                const ItemIcon = item.icon
                            
                                return (
                                  <button
                                    key={item.label}
                                    type="button"
                                    onClick={() => setActiveMenu(null)}
                                    className="group flex min-h-[112px] flex-col items-start rounded-xl border border-transparent bg-background/60 p-3 text-left transition-all duration-200 hover:border-primary/20 hover:bg-surface-hover"
                                  >
                                    <div className="mb-3 flex w-full items-center justify-between">
                                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/10 bg-primary/10 transition-colors group-hover:bg-primary/15">
                                        <ItemIcon size={17} className="text-primary" />
                                      </div>
                                
                                      {item.badge && (
                                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-background">
                                          {item.badge}
                                        </span>
                                      )}
                                    </div>
                                  
                                    <span className="text-sm font-semibold text-foreground">
                                      {item.label}
                                    </span>
                                  
                                    <span className="mt-1 text-xs leading-relaxed text-muted">
                                      {item.description}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>

                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </nav>

          {/* Perfil */}
          <button
            type="button"
            title="Meu perfil"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-background text-sm font-bold transition-all hover:border-primary/50 hover:bg-surface-hover"
          >
            K
          </button>
        </div>
      </header>

      {/* Conteúdo */}
      <div className="mx-auto max-w-[1440px] px-6">
        <section className="flex flex-wrap items-center justify-between gap-8 border-b border-border py-7">
          <div>
            <h1 className="font-heading text-[28px] font-bold tracking-tight text-foreground">
              {greeting}, Kauan
              <span className="text-primary">.</span>
            </h1>

            <p className="mt-2 text-[13px] font-medium capitalize text-muted">
              {formattedDate}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5">
              <CircleCheck size={13} className="text-primary" />
              <span className="text-xs font-medium text-primary">
                Sincronizado
              </span>
            </div>

            <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 focus-within:border-primary/50">
              <Search size={16} className="shrink-0 text-subtle" />

              <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar em tudo"
                  style={{ outline: 'none' }}
                  className="w-36 border-0 bg-transparent text-sm text-foreground focus:outline-none focus:ring-0 sm:w-44"
                />

              <span className="hidden rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-subtle sm:block">
                Ctrl K
              </span>
            </div>

            <button
              type="button"
              onClick={() => setQuickCaptureOpen((current) => !current)}
              className="flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-background transition-colors hover:bg-primary-hover"
            >
              <Plus size={17} />
              Captura rápida
            </button>
          </div>
        </section>

        {quickCaptureOpen && (
          <div className="mt-5 rounded-xl border border-border bg-surface p-4">
            <p className="mb-2 text-sm font-semibold">
              Captura rápida
            </p>

            <input
              type="text"
              autoFocus
              placeholder="O que você deseja registrar?"
              className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary/50"
            />

            <p className="mt-2 text-xs text-subtle">
              O salvamento será implementado posteriormente.
            </p>
          </div>
        )}

        <main className="py-7">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
