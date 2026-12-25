import { useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, Lock, Mail, Sparkles, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';

export function AuthScreen() {
  const { login, register } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('São Paulo, BR');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'register') {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          city: city.trim() || 'São Paulo, BR',
        });
      } else {
        await login({
          email: email.trim(),
          password,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível autenticar. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-ivory px-5 py-10 text-espresso">
      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-center">
          <BrandLogo />
        </div>

        <div className="mt-8 text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-linen px-3.5 py-1 text-xs font-medium text-terracotta">
            <Sparkles className="h-3.5 w-3.5" /> Atelier Digital de Estilo
          </p>
          <h1 className="mt-4 font-editorial text-4xl font-semibold leading-tight text-espresso">
            {mode === 'register' ? 'Crie sua conta ModeLLISA' : 'Bem-vinda de volta'}
          </h1>
          <p className="mt-2 text-sm text-espresso/65">
            {mode === 'register'
              ? 'Seu guarda-roupa, medidas e curadoria de looks salvos com segurança na nuvem.'
              : 'Acesse seu closet inteligente, estúdio flat-lay e histórico de looks.'}
          </p>
        </div>

        <div className="mt-7 rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-2 rounded-full bg-linen p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-full py-2 transition ${
                mode === 'register'
                  ? 'bg-espresso text-ivory shadow-sm'
                  : 'text-espresso/65 hover:text-espresso'
              }`}
            >
              Criar conta
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-full py-2 transition ${
                mode === 'login'
                  ? 'bg-espresso text-ivory shadow-sm'
                  : 'text-espresso/65 hover:text-espresso'
              }`}
            >
              Entrar
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="text-xs font-medium text-espresso/75">Nome</label>
                <div className="relative mt-1">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso/40" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Isabela Mendes"
                    className="w-full rounded-xl border border-espresso/15 bg-ivory/60 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-terracotta"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-espresso/75">E-mail</label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso/40" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full rounded-xl border border-espresso/15 bg-ivory/60 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-terracotta"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-espresso/75">Senha</label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso/40" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo de 6 caracteres"
                  className="w-full rounded-xl border border-espresso/15 bg-ivory/60 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-terracotta"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="text-xs font-medium text-espresso/75">Cidade</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="São Paulo, BR"
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-terracotta"
                />
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3 text-sm font-medium text-ivory transition hover:bg-espresso/90 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Conectando...</span>
                </>
              ) : (
                <>
                  <span>{mode === 'register' ? 'Criar conta gratuita' : 'Acessar meu closet'}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <footer className="mx-auto mt-8 w-full max-w-md text-center text-xs text-espresso/45">
        Plano gratuito inclui até 10 peças no closet e 5 looks gerados por semana.
      </footer>
    </div>
  );
}
