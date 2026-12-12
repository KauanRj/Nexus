
import { useState } from 'react'
import { motion } from 'motion/react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import {
  loginSchema,
  type LoginFormData,
} from '../schemas/loginSchema'

import { login } from '../services/authService'
import { ApiError } from '../services/api'

function readLogoutError(state: unknown): unknown {
  if (typeof state !== 'object' || state === null || !('logoutError' in state)) return undefined
  return state.logoutError
}

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const logoutError = readLogoutError(location.state)
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [serverError, setServerError] = useState<string | null>(
    typeof logoutError === 'string' ? logoutError : null,
  )
    
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  async function onSubmit(data: LoginFormData) {
  setServerError(null)

  try {
    await login(data)

    navigate('/dashboard', { replace: true })
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        setServerError('Email ou senha incorretos.')
        return
      }

      if (error.status === 429) {
        setServerError('Muitas tentativas de acesso. Aguarde um pouco antes de tentar novamente.')
        return
      }

      if (error.status >= 500) {
        setServerError('O servidor está indisponível. Tente novamente.')
        return
      }

      setServerError(error.message)
      return
    }

    setServerError(
      'Não foi possível conectar ao servidor. Verifique sua conexão.',
    )
  }
}

  return (
    <main className="flex min-h-[100dvh] w-full min-w-0 items-start justify-center overflow-y-auto bg-background px-0 py-0 md:min-h-screen md:items-center md:p-6 lg:p-10">
      <div className="grid min-h-[100dvh] w-full min-w-0 max-w-none overflow-visible border-0 border-border bg-background md:min-h-[680px] md:max-w-[1320px] md:overflow-hidden md:rounded-2xl md:border md:bg-surface lg:h-[calc(100vh-80px)] lg:min-h-[620px] lg:max-h-[760px] lg:grid-cols-2 lg:rounded-[24px]">

        {/* Painel de apresentação */}
        <section className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-[#141414] p-10 lg:flex xl:p-14">

          <div className="pointer-events-none absolute -right-32 top-1/4 h-96 w-96 rounded-full bg-primary/10 blur-[120px]" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-primary/5 blur-[100px]" />

          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative z-10 flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-background">
              <Sparkles size={21} strokeWidth={2.2} />
            </div>

            <span className="font-heading text-xl font-extrabold tracking-tight">
              NEXUS<span className="text-primary">.</span>
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="relative z-10 max-w-lg"
          >
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Seu espaço, suas possibilidades
            </div>

            <h1 className="font-heading text-4xl font-bold leading-[1.2] tracking-tight xl:text-5xl">
              Organize suas ideias.
              <br />
              <span className="text-gradient">
                Conecte seus objetivos.
              </span>
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-muted">
              Um único espaço para suas anotações, tarefas, estudos e projetos.
              Tudo conectado para ajudar você a transformar planos em resultados.
            </p>

            <div className="mt-12 space-y-5">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface">
                  <Sparkles size={18} className="text-primary" />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    Conhecimento conectado
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Suas ideias organizadas em um só lugar.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface">
                  <ShieldCheck size={18} className="text-primary" />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    Privacidade e controle
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Seu espaço pessoal protegido.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          <div className="relative z-10 flex items-center justify-between text-xs text-subtle">
            <span>© 2026 NEXUS. All rights reserved.</span>
            <span>Personal productivity system</span>
          </div>
        </section>

        {/* Painel de autenticação */}
        <section className="relative flex min-h-[100dvh] w-full min-w-0 flex-col items-stretch justify-start px-6 pb-[calc(24px+env(safe-area-inset-bottom))] pt-[calc(88px+env(safe-area-inset-top))] md:min-h-0 md:flex-row md:items-center md:justify-center md:px-12 md:py-12 lg:px-14 xl:px-20">

          <div className="absolute left-6 top-[calc(20px+env(safe-area-inset-top))] flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-background">
              <Sparkles size={19} />
            </div>

            <span className="font-heading text-lg font-extrabold">
              NEXUS<span className="text-primary">.</span>
            </span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="w-full min-w-0 max-w-[420px]"
          >
            <div className="mb-7 md:mb-9">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-[#202020] md:mb-5 md:h-12 md:w-12">
                <LockKeyhole size={20} className="text-primary" />
              </div>

              <h2 className="font-heading text-[26px] font-bold tracking-tight md:text-3xl">
                Bem-vindo de volta
              </h2>

              <p className="mt-2 text-sm leading-6 text-muted">
                Entre na sua conta para continuar de onde parou.
              </p>
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-4 md:space-y-5"
            >

              {/* Email */}
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium">
                  Endereço de email
                </label>

                <div className="group relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-subtle transition-colors group-focus-within:text-primary"
                  />

                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="seu@email.com"
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    {...register('email')}
                    className={`h-12 w-full rounded-xl border bg-[#141414] pl-11 pr-4 text-base text-foreground outline-none transition-all placeholder:text-subtle hover:border-border-hover focus:border-primary focus:ring-4 focus:ring-primary/10 md:text-sm ${
                      errors.email ? 'border-danger' : 'border-control'
                    }`}
                  />
                </div>

                {errors.email && (
                  <p
                    id="email-error"
                    role="alert"
                    className="mt-2 text-xs text-danger"
                  >
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Senha */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="password" className="text-sm font-medium">
                    Senha
                  </label>

                  <button
                    type="button"
                    className="text-xs font-medium text-primary transition-colors hover:text-accent"
                  >
                    Esqueceu a senha?
                  </button>
                </div>

                <div className="group relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-subtle transition-colors group-focus-within:text-primary"
                  />

                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Digite sua senha"
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                    {...register('password')}
                    className={`h-12 w-full rounded-xl border bg-[#141414] pl-11 pr-12 text-base text-foreground outline-none transition-all placeholder:text-subtle hover:border-border-hover focus:border-primary focus:ring-4 focus:ring-primary/10 md:text-sm ${
                      errors.password ? 'border-danger' : 'border-control'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {errors.password && (
                  <p
                    id="password-error"
                    role="alert"
                    className="mt-2 text-xs text-danger"
                  >
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Lembrar sessão */}
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[#10B981]"
                />

                <span className="text-sm text-muted">
                  Manter minha sessão
                </span>
              </label>

              {/* Erro do backend */}
              {serverError && (
                <div
                  role="alert"
                  className="break-words rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
                >
                  {serverError}
                </div>
              )}

              {/* Botão */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-[#07110D] transition-all hover:bg-accent hover:shadow-[0_0_25px_rgba(16,185,129,0.15)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Entrando...' : 'Entrar na minha conta'}

                {!isSubmitting && (
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            <div className="mt-7 flex min-h-11 items-center justify-center gap-2 text-xs text-subtle md:mt-9">
              <ShieldCheck size={15} className="text-primary" />
              Ambiente privado e protegido
            </div>

            <p className="mt-6 text-center text-xs text-subtle md:mt-10 lg:hidden">
              © 2026 NEXUS. All rights reserved.
            </p>
          </motion.div>
        </section>
      </div>
    </main>
  )
}

export default LoginPage
