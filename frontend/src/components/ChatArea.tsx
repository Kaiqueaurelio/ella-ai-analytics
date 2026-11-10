import React, { useRef, useEffect, useState } from 'react';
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
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Volume2,
  Globe,
} from 'lucide-react';
import { Message, AttachmentInfo } from '../types';

interface ChatAreaProps {
  messages: Message[];
  streamingToken: string;
  isStreaming: boolean;
  onQuickPrompt: (prompt: string) => void;
  onRegenerateLast?: () => void;
  activeProjectName?: string;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  streamingToken,
  isStreaming,
  onQuickPrompt,
  onRegenerateLast,
  activeProjectName,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Record<number, 'up' | 'down' | undefined>>({});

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

  const handleFeedback = (index: number, type: 'up' | 'down') => {
    setFeedback((prev) => ({
      ...prev,
      [index]: prev[index] === type ? undefined : type,
    }));
  };

  const handleReadAloud = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0b0f19] overflow-hidden">
      {/* Barra Superior Discreta e Elegante (Estilo ChatGPT com Marca Decode Analytics) */}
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

        {/* Emblema Sutil de Inteligência Ella */}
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

            {/* Cards de Início Rápido (Inspirados nas Ações do ChatGPT) */}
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
                    className={`max-w-[85%] rounded-3xl p-4 sm:p-5 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#1b2234] text-white shadow-lg border border-slate-700/60'
                        : 'bg-transparent text-slate-100'
                    }`}
                  >
                    {!isUser && (
                      <div className="flex items-center gap-2 mb-2 text-xs text-brand-300 font-semibold tracking-wide">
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
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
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
                          onClick={() => handleReadAloud(msg.content)}
                          className="p-1.5 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition"
                          title="Ler em voz alta"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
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
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-700 to-indigo-600 flex items-center justify-center p-1.5 shadow-md flex-shrink-0 mt-0.5 animate-pulse">
                  <img src="/logo.svg" alt="Ella" className="w-full h-full" />
                </div>
                <div className="max-w-[85%] rounded-3xl p-4 sm:p-5 text-sm leading-relaxed text-slate-100">
                  <div className="flex items-center gap-1.5 mb-2 text-xs text-brand-300 font-semibold">
                    <span>Ella Ribeiro</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-ping"></span>
                  </div>
                  <div className="prose prose-invert prose-sm max-w-none break-words">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {streamingToken || 'Pensando...'}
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
