import React, { useRef, useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Sparkles,
  Menu,
  Copy,
  Check,
  Code2,
  FileText,
  Lightbulb,
  GraduationCap,
  Paperclip,
  User,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Volume2,
  VolumeX,
  Globe,
  Download,
  BarChart3,
  ChevronDown,
} from 'lucide-react';
import { Message, AttachmentInfo, ModelInfo } from '../types';
import { ELLA_AVATAR } from '../assets/ellaAvatar';
import { speak } from '../services/voice';
import { ModelSelector } from './ModelSelector';

interface CodeBlockProps {
  language: string;
  code: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-white/[0.08] bg-[#0c1017] shadow-lg">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#141822] border-b border-white/[0.06] text-xs">
        <div className="flex items-center gap-1.5 text-slate-400 font-mono">
          <Code2 className="w-3.5 h-3.5 text-brand-400" />
          <span className="uppercase text-[11px] font-semibold text-slate-300">
            {language || 'código'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopyCode}
          className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition px-2 py-0.5 rounded hover:bg-white/[0.06]"
          title="Copiar código"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copiado</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copiar</span>
            </>
          )}
        </button>
      </div>
      <div className="p-3.5 overflow-x-auto font-mono text-xs text-slate-200 leading-relaxed selection:bg-brand-500/40">
        <pre className="m-0 p-0 bg-transparent font-mono">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};

const markdownComponents = {
  code({ node, inline, className, children, ...props }: any) {
    const match = /language-(\w+)/.exec(className || '');
    const codeString = String(children).replace(/\n$/, '');
    const isMultiline = codeString.includes('\n') || !!match;

    if (!inline && isMultiline) {
      return <CodeBlock language={match ? match[1] : ''} code={codeString} />;
    }
    return (
      <code
        className="bg-white/[0.08] text-amber-200/95 font-mono text-xs px-1.5 py-0.5 rounded border border-white/[0.08]"
        {...props}
      >
        {children}
      </code>
    );
  },
  table({ children }: any) {
    return (
      <div className="overflow-x-auto my-3 rounded-xl border border-white/[0.08] shadow-md">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          {children}
        </table>
      </div>
    );
  },
  thead({ children }: any) {
    return (
      <thead className="bg-[#161b26] text-slate-200 border-b border-white/[0.08]">
        {children}
      </thead>
    );
  },
  th({ children }: any) {
    return (
      <th className="px-3.5 py-2.5 font-semibold text-slate-200">
        {children}
      </th>
    );
  },
  td({ children }: any) {
    return (
      <td className="px-3.5 py-2 border-b border-white/[0.04] text-slate-300">
        {children}
      </td>
    );
  },
  blockquote({ children }: any) {
    return (
      <blockquote className="border-l-4 border-brand-500/60 pl-3.5 py-1 my-2.5 bg-brand-500/[0.04] rounded-r-lg text-slate-300 italic">
        {children}
      </blockquote>
    );
  },
  a({ href, children }: any) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-brand-400 hover:text-brand-300 underline underline-offset-2 transition"
      >
        {children}
      </a>
    );
  },
};

interface ChatAreaProps {
  messages: Message[];
  streamingToken: string;
  isStreaming: boolean;
  onQuickPrompt: (prompt: string) => void;
  onRegenerateLast?: () => void;
  activeProjectName?: string;
  onToggleSidebar?: () => void;
  models?: ModelInfo[];
  selectedModel?: string;
  onSelectModel?: (id: string) => void;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  streamingToken,
  isStreaming,
  onQuickPrompt,
  onRegenerateLast,
  activeProjectName,
  onToggleSidebar,
  models,
  selectedModel,
  onSelectModel,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Record<number, 'up' | 'down' | undefined>>({});
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingToken]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    setShowScrollBottom(distanceFromBottom > 120);
  };

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  };

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleFeedback = (index: number, type: 'up' | 'down') => {
    setFeedback((prev) => ({
      ...prev,
      [index]: prev[index] === type ? undefined : type,
    }));
  };

  const stopSpeakRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopSpeakRef.current?.(), []);

  const handleReadAloud = (text: string, index: number) => {
    const wasSame = speakingIndex === index;
    stopSpeakRef.current?.();
    stopSpeakRef.current = null;
    if (wasSame) { setSpeakingIndex(null); return; }
    setSpeakingIndex(index);
    stopSpeakRef.current = speak(text, {
      onEnd: () => setSpeakingIndex((i) => (i === index ? null : i)),
      onError: (e) => { setSpeakingIndex(null); alert(e.message); },
    });
  };

  const handleExportMarkdown = () => {
    if (messages.length === 0) return;
    const dateStr = new Date().toISOString().split('T')[0];
    let mdContent = `# Conversa com Ella Ribeiro\n\n`;
    mdContent += `*Data: ${new Date().toLocaleString('pt-BR')}*\n`;
    if (activeProjectName) {
      mdContent += `*Projeto: ${activeProjectName}*\n`;
    }
    mdContent += `*Criador: Kaique Aurélio | Decode Analytics*\n\n---\n\n`;

    messages.forEach((m) => {
      const roleName = m.role === 'user' ? 'Você' : 'Ella Ribeiro';
      mdContent += `### **${roleName}**\n\n${m.content}\n\n`;
      if (m.attachments) {
        try {
          const parsed = typeof m.attachments === 'string' ? JSON.parse(m.attachments) : m.attachments;
          if (Array.isArray(parsed) && parsed.length > 0) {
            mdContent += `*Anexos: ${parsed.map((a: any) => a.filename).join(', ')}*\n\n`;
          }
        } catch (_) {}
      }
      mdContent += `---\n\n`;
    });

    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `conversa-ella-ribeiro-${dateStr}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0d0f12] overflow-hidden">
      {/* Barra Superior Discreta e Elegante (Estilo ChatGPT com Marca Decode Analytics) */}
      <header className="min-h-[52px] border-b border-white/[0.05] px-3 sm:px-6 py-2 sm:py-3 flex items-center justify-between bg-[#11141a]/60 backdrop-blur-xl z-10">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={onToggleSidebar} className="ella-menu-toggle" aria-label="Abrir ou fechar menu"><Menu className="w-5 h-5" /></button>
          <div className="w-8 h-8 rounded-full overflow-hidden border border-white/15 shadow-sm bg-slate-900 flex-shrink-0">
            <img
              src={ELLA_AVATAR}
              alt="Ella Ribeiro"
              className="block w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src = '/ella-avatar.png';
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white tracking-tight text-sm">
              Ella Ribeiro
            </span>
            <span className="text-white/20 hidden sm:inline">·</span>
            <span className="text-xs text-slate-400 font-normal hidden sm:inline">Decode Analytics</span>
          </div>

          {models && models.length > 0 && onSelectModel && (
            <ModelSelector
              models={models}
              selectedModel={selectedModel || models[0].id}
              onSelectModel={onSelectModel}
            />
          )}

          {activeProjectName && (
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] bg-white/[0.04] text-slate-300 border border-white/[0.08] px-2.5 py-0.5 rounded-full font-medium">
              📁 {activeProjectName}
            </span>
          )}
        </div>

        {/* Emblema Sutil de Inteligência Ella e Ações */}
        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-slate-300 hover:text-white transition"
              title="Exportar conversa atual como arquivo Markdown (.md)"
              aria-label="Exportar conversa em Markdown"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Exportar .md</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 py-1 px-3 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-brand-400" />
            <span className="font-medium text-xs">Ella</span>
          </div>
        </div>
      </header>

      {/* Conteúdo de Mensagens ou Tela Inicial */}
      <div
        className="flex-1 overflow-y-auto p-4 sm:p-6 relative"
        ref={scrollRef}
        onScroll={handleScroll}
      >
        {messages.length === 0 && !streamingToken ? (
          <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto text-center px-4">
            {/* Ícone Minimalista Estilo Gemini Glow */}
            <div className="relative mb-6">
              <div className="w-20 h-20 rounded-full border-2 border-brand-400/40 overflow-hidden shadow-xl shadow-indigo-950/40 bg-slate-900">
                <img
                  src={ELLA_AVATAR}
                  alt="Ella Ribeiro"
                  className="block w-full h-full rounded-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = '/ella-avatar.png';
                  }}
                />
              </div>
            </div>

            <h2 className="text-3xl font-medium text-white tracking-tight">
              Olá! Eu sou Ella Ribeiro.
            </h2>
            <p className="text-base text-slate-400 font-normal mt-1.5">
              Como posso ajudar você hoje?
            </p>

            {/* Cards de Sugestões Minimalistas estilo Gemini/GPT */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-8 w-full">
              <button
                onClick={() =>
                  onQuickPrompt(
                    'Como estruturar uma consulta SQL analítica com window functions e agregações para identificar churn de clientes?'
                  )
                }
                className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] text-left transition duration-150 group"
              >
                <div className="flex items-center gap-2 text-slate-200 text-xs font-medium mb-1">
                  <BarChart3 className="w-4 h-4 text-emerald-300" />
                  Dados & Analytics
                </div>
                <div className="text-xs text-slate-400 line-clamp-1">
                  Modelagem SQL, métricas e análise preditiva.
                </div>
              </button>

              <button
                onClick={() =>
                  onQuickPrompt(
                    'Como implementar uma arquitetura modular concorrente em Rust com Axum e Tokio?'
                  )
                }
                className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] text-left transition duration-150 group"
              >
                <div className="flex items-center gap-2 text-slate-200 text-xs font-medium mb-1">
                  <Code2 className="w-4 h-4 text-brand-300" />
                  Programação & Arquitetura
                </div>
                <div className="text-xs text-slate-400 line-clamp-1">
                  Construir sistemas performáticos, APIs com Axum e Rust.
                </div>
              </button>

              <button
                onClick={() =>
                  onQuickPrompt(
                    'Vamos planejar o roadmap e a arquitetura de um novo produto digital.'
                  )
                }
                className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] text-left transition duration-150 group"
              >
                <div className="flex items-center gap-2 text-slate-200 text-xs font-medium mb-1">
                  <Lightbulb className="w-4 h-4 text-indigo-300" />
                  Projetos & Estratégia
                </div>
                <div className="text-xs text-slate-400 line-clamp-1">
                  Estruturar ideias, cronogramas e escopo de soluções.
                </div>
              </button>

              <button
                onClick={() =>
                  onQuickPrompt(
                    'Explique de forma intuitiva como funciona o algoritmo de atenção em Transformers.'
                  )
                }
                className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] text-left transition duration-150 group"
              >
                <div className="flex items-center gap-2 text-slate-200 text-xs font-medium mb-1">
                  <GraduationCap className="w-4 h-4 text-sky-300" />
                  Tutoria & Aprendizado
                </div>
                <div className="text-xs text-slate-400 line-clamp-1">
                  Explicar conceitos avançados com analogias claras.
                </div>
              </button>

              <button
                onClick={() =>
                  onQuickPrompt(
                    'Vou anexar um documento ou código. Pode analisar pontos fortes e melhorias?'
                  )
                }
                className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] text-left transition duration-150 group"
              >
                <div className="flex items-center gap-2 text-slate-200 text-xs font-medium mb-1">
                  <FileText className="w-4 h-4 text-teal-300" />
                  Análise de Documentos
                </div>
                <div className="text-xs text-slate-400 line-clamp-1">
                  Revise relatórios e especificações técnicas com rigor.
                </div>
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              let attachments: AttachmentInfo[] = [];
              if (msg.attachments) {
                try {
                  attachments = JSON.parse(msg.attachments);
                } catch {
                  // ignore
                }
              }

              return (
                <div
                  key={msg.id || index}
                  className={`flex gap-3 sm:gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-9 h-9 rounded-full overflow-hidden border border-white/15 flex-shrink-0 mt-0.5 bg-slate-900">
                      <img
                        src={ELLA_AVATAR}
                        alt="Ella Ribeiro"
                        className="block w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = '/ella-avatar.png';
                        }}
                      />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl p-4 sm:p-5 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#1e232d] text-white shadow-sm border border-white/[0.08]'
                        : 'bg-transparent text-slate-100 pl-0 sm:pl-1'
                    }`}
                  >
                    {!isUser && (
                      <div className="flex items-center gap-2 mb-2 text-xs text-slate-300 font-medium tracking-tight">
                        <span>Ella Ribeiro</span>
                      </div>
                    )}

                    {/* Anexos */}
                    {attachments.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-1.5">
                        {attachments.map((att, i) => (
                          <div
                            key={i}
                            className="inline-flex items-center gap-1.5 text-[11px] bg-[#141b2c] border border-white/10 px-2.5 py-1 rounded-xl"
                          >
                            <Paperclip className="w-3 h-3 text-brand-300" />
                            <span className="font-mono">{att.filename}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="prose prose-invert prose-sm max-w-none break-words">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={markdownComponents}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>

                    {/* Barra de Ações Rápidas Abaixo da Mensagem (Igual ao ChatGPT) */}
                    {!isUser && (
                      <div className="flex items-center gap-1 mt-3 pt-2 text-slate-500">
                        <button
                          onClick={() => handleCopy(msg.content, index)}
                          className="p-1.5 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition"
                          title="Copiar resposta"
                        >
                          {copiedIndex === index ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          onClick={() => handleReadAloud(msg.content, index)}
                          className={`p-1.5 rounded-lg transition ${
                            speakingIndex === index
                              ? 'text-brand-400 bg-brand-500/20 animate-pulse'
                              : 'hover:text-slate-200 hover:bg-slate-800'
                          }`}
                          title={
                            speakingIndex === index
                              ? 'Parar leitura em voz alta'
                              : 'Ler em voz alta'
                          }
                          aria-label={
                            speakingIndex === index
                              ? 'Parar áudio'
                              : 'Ouvir resposta'
                          }
                        >
                          {speakingIndex === index ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          onClick={() => handleFeedback(index, 'up')}
                          className={`p-1.5 rounded-lg hover:bg-slate-800 transition ${
                            feedback[index] === 'up' ? 'text-brand-400' : 'hover:text-slate-200'
                          }`}
                          title="Boa resposta"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleFeedback(index, 'down')}
                          className={`p-1.5 rounded-lg hover:bg-slate-800 transition ${
                            feedback[index] === 'down' ? 'text-red-400' : 'hover:text-slate-200'
                          }`}
                          title="Resposta ruim"
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>

                        {onRegenerateLast && index === messages.length - 1 && (
                          <button
                            onClick={onRegenerateLast}
                            disabled={isStreaming}
                            className="p-1.5 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition text-slate-500 hover:text-white"
                            title="Regenerar resposta"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center flex-shrink-0 mt-0.5 text-slate-300">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Resposta em Streaming Ativo */}
            {isStreaming && (
              <div className="flex gap-3 sm:gap-4 justify-start">
                <div className="w-9 h-9 rounded-full overflow-hidden border border-white/15 flex-shrink-0 mt-0.5 bg-slate-900 animate-pulse">
                  <img
                    src={ELLA_AVATAR}
                    alt="Ella Ribeiro"
                    className="block w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = '/ella-avatar.png';
                    }}
                  />
                </div>
                <div className="max-w-[85%] rounded-3xl p-4 sm:p-5 text-sm leading-relaxed text-slate-100">
                  <div className="flex items-center gap-1.5 mb-2 text-xs text-brand-300 font-semibold">
                    <span>Ella Ribeiro</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-ping"></span>
                  </div>
                  <div className="prose prose-invert prose-sm max-w-none break-words">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={markdownComponents}
                    >
                      {streamingToken || 'Pensando...'}
                    </ReactMarkdown>
                    <span className="inline-block w-1.5 h-4 bg-brand-400 ml-1 animate-pulse align-middle" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Botão Flutuante de Rolar para o Final (Estilo ChatGPT / Gemini) */}
        {showScrollBottom && (
          <button
            type="button"
            onClick={scrollToBottom}
            className="fixed sm:absolute bottom-28 sm:bottom-6 right-6 z-30 w-8 h-8 rounded-full bg-[#1e232d] hover:bg-slate-700 text-slate-300 hover:text-white border border-white/10 shadow-xl flex items-center justify-center transition-all transform hover:scale-105 active:scale-95 animate-in fade-in"
            title="Rolar para as mensagens mais recentes"
            aria-label="Rolar para o final"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
