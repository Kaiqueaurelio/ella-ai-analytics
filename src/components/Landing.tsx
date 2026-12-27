import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  Brain,
  Briefcase,
  Code2,
  FileText,
  FolderKanban,
  GraduationCap,
  History,
  MessagesSquare,
  Mic,
  PenLine,
  Sparkles,
} from 'lucide-react';
import { ELLA_AVATAR } from '../assets/ellaAvatar';
import { ELLA_MODES } from '../services/modes';

interface LandingProps {
  /** Visitante enviou uma pergunta: o App guarda o texto e abre o login. */
  onAsk: (prompt: string) => void;
  onLogin: () => void;
  onOpenLegal: (tab?: 'privacy' | 'terms' | 'consumer' | 'licenses') => void;
  loadError?: string;
}

const TASK_CHIPS = [
  {
    icon: GraduationCap,
    label: 'Estudo',
    prompt: 'Me explique um assunto da faculdade de um jeito simples, com um exemplo prático: ',
  },
  {
    icon: Briefcase,
    label: 'Trabalho',
    prompt: 'Me ajude a escrever uma mensagem profissional e direta para um cliente sobre: ',
  },
  {
    icon: Code2,
    label: 'Código',
    prompt: 'Revise este código e me diga o que melhorar, explicando o porquê:\n\n',
  },
  {
    icon: Sparkles,
    label: 'Rotina',
    prompt: 'Monte um plano simples para organizar minha semana, considerando que eu: ',
  },
  {
    icon: PenLine,
    label: 'Criação',
    prompt: 'Crie ideias de conteúdo para redes sociais sobre: ',
  },
];

const FEATURES = [
  {
    icon: MessagesSquare,
    title: 'Conversa de verdade, em tempo real',
    text: 'A resposta chega palavra por palavra, como num chat de verdade. Se o servidor cair, a Ella avisa — nunca finge uma resposta pronta.',
  },
  {
    icon: History,
    title: 'Histórico salvo na sua conta',
    text: 'Suas conversas ficam guardadas e você continua de onde parou, no celular ou no computador.',
  },
  {
    icon: Brain,
    title: 'Memória que você controla',
    text: 'Salve o que importa — seu nome, suas preferências, seus projetos — e apague quando quiser. A Ella só usa o que você autorizou.',
  },
  {
    icon: FolderKanban,
    title: 'Projetos com contexto',
    text: 'Agrupe conversas por projeto e a Ella responde sabendo do objetivo, das tecnologias e do estado atual.',
  },
  {
    icon: Mic,
    title: 'Voz para falar e ouvir',
    text: 'Dite sua pergunta, converse por voz e ouça as respostas em português, com a voz que você escolher.',
  },
  {
    icon: FileText,
    title: 'PDF e arquivos no chat',
    text: 'Anexe PDF com texto, documentos e código e a Ella lê o conteúdo na conversa. PDF escaneado e imagem ela avisa que não leu, sem inventar.',
  },
];

const FAQ = [
  {
    q: 'A Ella é gratuita?',
    a: 'Sim: o plano Grátis inclui 50 mensagens por dia, com login pelo Google. O plano Pro (sem esse limite) ainda não está à venda; quando existir, terá preço e condições claros aqui — sem cobrança surpresa.',
  },
  {
    q: 'Por que preciso entrar com o Google?',
    a: 'Para o seu histórico, suas memórias e seus projetos ficarem salvos na sua conta e só você ter acesso a eles. A Ella não posta nada em seu nome.',
  },
  {
    q: 'O que acontece com a pergunta que escrevo aqui na página inicial?',
    a: 'Ela fica guardada no seu navegador até você entrar. Depois do login, a pergunta é enviada de verdade e a resposta aparece no chat.',
  },
  {
    q: 'A Ella lê PDF e imagens?',
    a: 'PDF com texto selecionável, sim — ela extrai e usa o conteúdo na conversa. PDF escaneado (só imagem) e imagens anexadas ela ainda não lê, e avisa isso em vez de inventar uma análise.',
  },
  {
    q: 'Quem criou a Ella Ribeiro?',
    a: 'Kaique Aurélio, fundador da Decode Analytics, em Carapicuíba/SP. A Ella é a assistente de inteligência artificial da Decode.',
  },
  {
    q: 'A Ella pode errar?',
    a: 'Pode, como qualquer IA. Confira informações importantes antes de decidir — e use o modo Profundo quando a resposta precisar de mais precisão.',
  },
];

export const Landing: React.FC<LandingProps> = ({ onAsk, onLogin, onOpenLegal, loadError }) => {
  const [prompt, setPrompt] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    const text = prompt.trim();
    if (!text) {
      textareaRef.current?.focus();
      return;
    }
    onAsk(text);
  };

  const prefill = (text: string) => {
    setPrompt(text);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#0d0f12] text-slate-200">
      {/* Topo */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <img
            src={ELLA_AVATAR}
            alt="Ella Ribeiro"
            className="h-10 w-10 rounded-full border border-white/15 object-cover"
          />
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-tight text-white">Ella Ribeiro</p>
            <p className="text-[11px] uppercase tracking-widest text-slate-400">Decode Analytics</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLogin}
            className="min-h-11 whitespace-nowrap rounded-full px-3 text-sm font-medium text-slate-200 sm:px-4 transition hover:bg-white/[0.06]"
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="min-h-11 whitespace-nowrap rounded-full bg-brand-400 px-3.5 text-sm font-semibold text-slate-950 sm:px-4 transition hover:bg-brand-300 active:scale-[0.98]"
          >
            Começar grátis
          </button>
        </div>
      </header>

      {/* Hero com composer funcional */}
      <main className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <section className="mx-auto max-w-3xl pb-14 pt-8 text-center sm:pt-16">
          <img
            src="/ella-terno.webp"
            alt="Ella Ribeiro, assistente de IA da Decode Analytics"
            className="mx-auto h-72 w-52 rounded-[2rem] border-2 border-brand-400/50 object-cover object-top shadow-2xl sm:h-96 sm:w-64"
          />
          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.25em] text-brand-300">
            Assistente de IA da Decode Analytics
          </p>
          <h1 className="mt-3 font-display text-4xl leading-[1.08] tracking-tight text-white sm:text-6xl">
            Pense, estude e crie com a Ella ao seu lado.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            Escreva sua pergunta agora. Ao entrar com o Google, ela é enviada de
            verdade e a conversa fica salva na sua conta — grátis para começar.
          </p>

          {loadError && (
            <p
              role="alert"
              className="mx-auto mt-6 max-w-xl rounded-2xl border border-rose-900/60 bg-rose-950/30 px-4 py-3 text-sm text-rose-200"
            >
              {loadError}
            </p>
          )}

          <div className="mt-8 rounded-[1.75rem] border border-white/10 bg-[#151922] p-2 text-left shadow-2xl transition focus-within:border-brand-400/60">
            <label htmlFor="landing-composer" className="sr-only">
              Pergunte qualquer coisa para a Ella Ribeiro
            </label>
            <textarea
              id="landing-composer"
              ref={textareaRef}
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder="Pergunte qualquer coisa para a Ella…"
              className="ella-chat-textarea max-h-44 min-h-[76px] w-full resize-none bg-transparent px-3 pb-2 pt-2 text-base leading-relaxed text-slate-100 placeholder-slate-500 focus:outline-none"
            />
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="hidden text-[11px] text-slate-500 sm:inline">
                Enter envia · Shift + Enter quebra a linha
              </span>
              <span className="text-[11px] text-slate-500 sm:hidden">Grátis para começar</span>
              <button
                type="button"
                onClick={submit}
                aria-label="Enviar pergunta e entrar"
                className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-95 ${
                  prompt.trim()
                    ? 'bg-brand-400 text-slate-950 hover:bg-brand-300'
                    : 'bg-white/[0.07] text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                <ArrowUp className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {TASK_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => prefill(chip.prompt)}
                className="flex min-h-11 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 text-xs font-medium text-slate-300 transition hover:border-brand-400/50 hover:text-white"
              >
                <chip.icon className="h-3.5 w-3.5 text-brand-300" />
                {chip.label}
              </button>
            ))}
          </div>
        </section>

        {/* Recursos reais */}
        <section className="border-t border-white/[0.06] py-14">
          <h2 className="font-display text-3xl tracking-tight text-white sm:text-4xl">
            O que a Ella faz de verdade
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
            Sem recurso de fachada: tudo abaixo já funciona no app. O que ainda
            não existe, a gente não anuncia.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <article
                key={feature.title}
                className="rounded-3xl border border-white/[0.07] bg-white/[0.025] p-5"
              >
                <feature.icon className="h-5 w-5 text-brand-300" />
                <h3 className="mt-3 text-sm font-semibold text-white">{feature.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Como funciona + modos */}
        <section className="grid gap-10 border-t border-white/[0.06] py-14 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl tracking-tight text-white">Como funciona</h2>
            <ol className="mt-6 space-y-5">
              {[
                ['Escreva sua pergunta', 'Aqui mesmo, na primeira tela — sem cadastro antes de pensar.'],
                ['Entre com o Google', 'Um toque e sua conta está pronta, com histórico e memória só seus.'],
                ['Converse e continue depois', 'A resposta chega em tempo real e a conversa fica salva para você retomar.'],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-400/40 text-sm font-semibold text-brand-300">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">{title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-slate-400">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="font-display text-3xl tracking-tight text-white">Você escolhe o ritmo</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Nada de nome técnico: escolha como a Ella deve responder em cada conversa.
            </p>
            <div className="mt-6 space-y-3">
              {ELLA_MODES.map((mode) => (
                <div
                  key={mode.id}
                  className="flex items-start justify-between gap-4 rounded-3xl border border-white/[0.07] bg-white/[0.025] px-5 py-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{mode.label}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-400">{mode.description}</p>
                  </div>
                  {mode.id === 'rapido' && (
                    <span className="shrink-0 rounded-full bg-brand-500/15 px-2.5 py-1 text-[11px] font-semibold text-brand-300">
                      Padrão
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Planos honestos */}
        <section className="border-t border-white/[0.06] py-14">
          <h2 className="font-display text-3xl tracking-tight text-white">Planos, sem letra miúda</h2>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <article className="rounded-3xl border border-brand-400/40 bg-brand-500/[0.06] p-6">
              <p className="text-sm font-semibold text-white">Grátis</p>
              <p className="mt-2 font-display text-4xl text-white">R$ 0</p>
              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-slate-300">
                <li>50 mensagens por dia, com os três modos de resposta</li>
                <li>Histórico, memória e projetos na sua conta</li>
                <li>Voz, ditado, PDF e pesquisa na web com fontes</li>
              </ul>
              <button
                type="button"
                onClick={onLogin}
                className="mt-6 min-h-11 w-full rounded-full bg-brand-400 px-4 text-sm font-semibold text-slate-950 transition hover:bg-brand-300 active:scale-[0.99]"
              >
                Começar grátis
              </button>
            </article>
            <article className="rounded-3xl border border-white/[0.07] bg-white/[0.025] p-6">
              <p className="text-sm font-semibold text-white">Pro</p>
              <p className="mt-2 font-display text-4xl text-slate-400">Em breve</p>
              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-slate-300">
                <li>Mensagens sem o limite diário do plano Grátis</li>
                <li>Todos os modos, PDF, voz e pesquisa na web com fontes</li>
              </ul>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                O Pro ainda não está à venda e não tem preço definido. Quando
                existir, você verá preço e condições antes de qualquer cobrança.
              </p>
            </article>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-white/[0.06] py-14">
          <h2 className="font-display text-3xl tracking-tight text-white">Perguntas frequentes</h2>
          <div className="mt-8 divide-y divide-white/[0.06] rounded-3xl border border-white/[0.07] bg-white/[0.02]">
            {FAQ.map((item) => (
              <details key={item.q} className="group px-5 py-1">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-2 text-sm font-medium text-white marker:hidden [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="text-brand-300 transition group-open:rotate-45">+</span>
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-slate-400">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-3">
            <img
              src={ELLA_AVATAR}
              alt="Ella Ribeiro"
              className="h-10 w-10 rounded-full border border-white/15 object-cover"
            />
            <div>
              <p className="text-sm font-semibold text-white">Ella Ribeiro</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">
                Assistente de inteligência artificial da Decode Analytics,
                criada por Kaique Aurélio em Carapicuíba/SP.
              </p>
            </div>
          </div>
          <nav aria-label="Links legais" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-400">
            <button type="button" className="min-h-11 hover:text-white" onClick={() => onOpenLegal('privacy')}>
              Privacidade
            </button>
            <button type="button" className="min-h-11 hover:text-white" onClick={() => onOpenLegal('terms')}>
              Termos de uso
            </button>
            <button type="button" className="min-h-11 hover:text-white" onClick={() => onOpenLegal('consumer')}>
              Direitos do consumidor
            </button>
            <button type="button" className="min-h-11 hover:text-white" onClick={() => onOpenLegal('licenses')}>
              Licenças
            </button>
          </nav>
        </div>
        <div className="border-t border-white/[0.06] py-4 text-center text-[11px] text-slate-500">
          Ella Ribeiro pode cometer erros. Verifique informações importantes.
        </div>
      </footer>
    </div>
  );
};
