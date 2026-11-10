import React, { useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Sparkles,
  Copy,
  Check,
  Code2,
  FileText,
  Lightbulb,
  GraduationCap,
  Paperclip,
  User,
} from 'lucide-react';
import { Message, AttachmentInfo } from '../types';

interface ChatAreaProps {
  messages: Message[];
  streamingToken: string;
  isStreaming: boolean;
  onQuickPrompt: (prompt: string) => void;
  activeProjectName?: string;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  streamingToken,
  isStreaming,
  onQuickPrompt,
  activeProjectName,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingToken]);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0b0f19] overflow-hidden">
      {/* Barra Superior Discreta (Estilo ChatGPT - Sem expor modelo técnico) */}
      <header className="h-14 border-b border-slate-800/80 px-6 flex items-center justify-between bg-[#0e1320]/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white tracking-wide text-sm">
              ELLA RIBEIRO
            </span>
            <span className="text-slate-600">/</span>
            <span className="text-xs text-brand-400 font-medium">Decode Analytics</span>
          </div>

          {activeProjectName && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] bg-brand-950 text-brand-300 border border-brand-800/60 px-2.5 py-0.5 rounded-full font-medium">
              📁 Projeto: {activeProjectName}
            </span>
          )}
        </div>

        {/* Emblema de Inteligência Oficial (Sem nomes de LLMs externos) */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 py-1 px-3 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-brand-400" />
            <span className="font-medium">Ella Inteligência</span>
          </div>
        </div>
      </header>

      {/* Conteúdo de Mensagens ou Tela Inicial */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6" ref={scrollRef}>
        {messages.length === 0 && !streamingToken ? (
          <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto text-center px-4">
            {/* Ícone de Destaque da Ella */}
            <div className="relative mb-5 group">
              <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 opacity-60 blur group-hover:opacity-100 transition duration-500"></div>
              <div className="relative w-16 h-16 rounded-2xl bg-[#141b2d] border border-brand-500/30 flex items-center justify-center p-3 shadow-2xl">
                <img src="/logo.svg" alt="Ella Ribeiro" className="w-10 h-10" />
              </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Olá! Eu sou Ella Ribeiro.
            </h2>
            <p className="text-base text-brand-300 font-medium mt-1">
              Como posso ajudar você hoje?
            </p>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-md">
              Uma inteligência artificial pessoal para conversar, criar, programar, analisar
              documentos e desenvolver projetos.
            </p>

            {/* Cards de Início Rápido */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8 w-full">
              <button
                onClick={() =>
                  onQuickPrompt(
                    'Como implementar uma arquitetura modular concorrente em Rust com Axum e Tokio?'
                  )
                }
                className="p-3.5 rounded-2xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/80 hover:border-brand-500/40 text-left transition-all duration-200 group"
              >
                <div className="flex items-center gap-2.5 text-brand-400 text-xs font-semibold mb-1">
                  <Code2 className="w-4 h-4 text-brand-400 group-hover:scale-110 transition" />
                  Programação & Arquitetura
                </div>
                <div className="text-xs text-slate-400 line-clamp-2">
                  Construir sistemas performáticos, APIs com Axum, depurar erros ou arquiteturas.
                </div>
              </button>

              <button
                onClick={() =>
                  onQuickPrompt(
                    'Vamos organizar e planejar um novo aplicativo! Por onde começamos o design de arquitetura?'
                  )
                }
                className="p-3.5 rounded-2xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/80 hover:border-brand-500/40 text-left transition-all duration-200 group"
              >
                <div className="flex items-center gap-2.5 text-indigo-400 text-xs font-semibold mb-1">
                  <Lightbulb className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition" />
                  Projetos & Criatividade
                </div>
                <div className="text-xs text-slate-400 line-clamp-2">
                  Estruturar ideias, cronogramas, telas ou dar continuidade a projetos em andamento.
                </div>
              </button>

              <button
                onClick={() =>
                  onQuickPrompt(
                    'Explique de forma intuitiva como redes neurais e modelos de linguagem aprendem a prever o próximo token.'
                  )
                }
                className="p-3.5 rounded-2xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/80 hover:border-brand-500/40 text-left transition-all duration-200 group"
              >
                <div className="flex items-center gap-2.5 text-purple-400 text-xs font-semibold mb-1">
                  <GraduationCap className="w-4 h-4 text-purple-400 group-hover:scale-110 transition" />
                  Tutoria & Aprendizado
                </div>
                <div className="text-xs text-slate-400 line-clamp-2">
                  Explicar conceitos difíceis com didática, analogias claras e exercícios práticos.
                </div>
              </button>

              <button
                onClick={() =>
                  onQuickPrompt(
                    'Vou anexar um documento ou código. Você pode analisar os pontos fortes e o que precisa ser ajustado?'
                  )
                }
                className="p-3.5 rounded-2xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/80 hover:border-brand-500/40 text-left transition-all duration-200 group"
              >
                <div className="flex items-center gap-2.5 text-teal-400 text-xs font-semibold mb-1">
                  <FileText className="w-4 h-4 text-teal-400 group-hover:scale-110 transition" />
                  Análise de Documentos
                </div>
                <div className="text-xs text-slate-400 line-clamp-2">
                  Revise relatórios, arquivos técnicos, especificações e contratos com precisão.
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
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-700 to-indigo-600 flex items-center justify-center p-1.5 shadow-md flex-shrink-0 mt-0.5">
                      <img src="/logo.svg" alt="Ella" className="w-full h-full" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-brand-600 text-white shadow-lg shadow-brand-900/20'
                        : 'bg-slate-900/90 border border-slate-800/90 text-slate-200 shadow-md'
                    }`}
                  >
                    {!isUser && (
                      <div className="flex items-center justify-between mb-1.5 text-xs text-brand-300 font-medium">
                        <span>Ella Ribeiro</span>
                        <button
                          onClick={() => handleCopy(msg.content, index)}
                          className="text-slate-400 hover:text-white p-1 rounded transition"
                          title="Copiar mensagem"
                        >
                          {copiedIndex === index ? (
                            <Check className="w-3.5 h-3.5 text-green-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}

                    {/* Anexos */}
                    {attachments.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {attachments.map((att, i) => (
                          <div
                            key={i}
                            className="inline-flex items-center gap-1.5 text-[11px] bg-slate-950/40 border border-white/10 px-2 py-1 rounded-md"
                          >
                            <Paperclip className="w-3 h-3 text-brand-300" />
                            <span className="font-mono">{att.filename}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="prose prose-invert prose-sm max-w-none break-words">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {msg.content}
                      </ReactMarkdown>
                    </div>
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
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-700 to-indigo-600 flex items-center justify-center p-1.5 shadow-md flex-shrink-0 mt-0.5 animate-pulse">
                  <img src="/logo.svg" alt="Ella" className="w-full h-full" />
                </div>
                <div className="max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed bg-slate-900/90 border border-slate-800/90 text-slate-200 shadow-md">
                  <div className="flex items-center gap-1.5 mb-1.5 text-xs text-brand-300 font-medium">
                    <span>Ella Ribeiro</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-ping"></span>
                  </div>
                  <div className="prose prose-invert prose-sm max-w-none break-words">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {streamingToken || '...'}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
