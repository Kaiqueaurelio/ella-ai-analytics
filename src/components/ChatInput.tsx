import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  Brain,
  FolderKanban,
  Mic,
  MicOff,
  AudioLines,
  Paperclip,
  Globe,
  Plus,
  Square,
  X,
  Loader2,
} from 'lucide-react';
import { AttachmentInfo } from '../types';
import { api } from '../services/api';

interface ChatInputProps {
  onSendMessage: (content: string, attachments: AttachmentInfo[], webSearch?: boolean) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  placeholder?: string;
  onOpenVoiceMode?: () => void;
  onOpenMemories?: () => void;
  onOpenProjects?: () => void;
  /** Sugestão tocada: pré-preenche o composer sem enviar (padrão SKYNET). */
  draft?: { text: string; nonce: number } | null;
}

const BLOCKED_EXTENSIONS = [
  'exe', 'bat', 'cmd', 'sh', 'bash', 'bin', 'php', 'phtml', 'pyc', 'pl',
  'cgi', 'vbs', 'vbe', 'wsf', 'wsh', 'scr', 'msi', 'msp', 'hta', 'jar',
];
const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB
const MAX_TEXT_LENGTH = 50_000;

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isStreaming,
  onStopStreaming,
  placeholder = 'Pergunte qualquer coisa para a Ella…',
  onOpenVoiceMode,
  onOpenMemories,
  onOpenProjects,
  draft,
}) => {
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<AttachmentInfo[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [webSearch, setWebSearch] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (_) {}
      }
    };
  }, []);

  const toggleListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError('Este navegador não tem ditado por voz. Tente Chrome, Edge ou Safari.');
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'pt-BR';

      recognition.onresult = (event: any) => {
        const lastIndex = event.results.length - 1;
        const transcript = event.results[lastIndex][0].transcript.trim();
        if (transcript) {
          setContent((prev) => {
            const trimmed = prev.trim();
            return trimmed ? `${trimmed} ${transcript}` : transcript;
          });
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch (err) {
      console.error('Falha ao iniciar reconhecimento de voz:', err);
      setIsListening(false);
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        220
      )}px`;
    }
  }, [content]);

  useEffect(() => {
    if (!draft) return;
    setContent(draft.text);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  }, [draft]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    if ((!content.trim() && attachments.length === 0) || isStreaming) return;
    if (content.length > MAX_TEXT_LENGTH) {
      setError('A mensagem excede o limite de 50.000 caracteres.');
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    onSendMessage(content.trim(), attachments, webSearch);
    setContent('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const fileList = Array.from(e.target.files);

    for (const file of fileList) {
      if (file.size > MAX_FILE_SIZE) {
        setError(`"${file.name}" excede o limite de 15 MB.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (BLOCKED_EXTENSIONS.includes(ext)) {
        setError(`Arquivos .${ext} não são permitidos por segurança.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    }

    setIsUploading(true);
    try {
      const uploaded = await api.uploadFiles(e.target.files);
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (err: any) {
      setError(err.message || 'Falha no upload do arquivo.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="ella-chat-composer p-3 sm:p-4 bg-gradient-to-t from-[#0b0f19] via-[#0b0f19] to-transparent">
      <div className="max-w-3xl mx-auto">
        {/* Interromper geração */}
        {isStreaming && (
          <div className="flex justify-center mb-2.5 animate-in fade-in slide-in-from-bottom-2">
            <button
              type="button"
              onClick={onStopStreaming}
              className="flex items-center gap-2 py-1.5 px-4 rounded-full bg-[#181c24] hover:bg-slate-700 text-slate-200 hover:text-white border border-white/10 shadow-xl text-xs font-medium transition active:scale-95"
            >
              <Square className="w-3 h-3 fill-current text-brand-400" />
              <span>Interromper resposta</span>
            </button>
          </div>
        )}

        {/* Lista de Anexos Prontos para Envio */}
        {attachments.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-2 animate-in fade-in slide-in-from-bottom-1">
            {attachments.map((att, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-[#141b2c] border border-brand-500/40 text-slate-200 text-xs px-3 py-1.5 rounded-xl shadow-lg"
              >
                <Paperclip className="w-3.5 h-3.5 text-brand-400" />
                <span className="font-mono truncate max-w-xs">{att.filename}</span>
                <span className="text-[10px] text-slate-500">
                  ({(att.size_bytes / 1024).toFixed(1)} KB{att.extracted_text ? ' · lido' : ' · conteúdo não lido'})
                </span>
                <button
                  onClick={() => handleRemoveAttachment(idx)}
                  className="text-slate-400 hover:text-red-400 transition ml-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {attachments.some((a) => a.read_note) && (
          <div className="mb-2 space-y-1">
            {attachments.filter((a) => a.read_note).map((a, i) => (
              <p key={i} className="text-xs text-amber-200 bg-amber-950/40 border border-amber-900/60 rounded-xl px-3 py-2">
                {a.filename}: {a.read_note}
              </p>
            ))}
          </div>
        )}

        {error && (
          <p role="alert" className="mb-2 text-xs text-rose-300 bg-rose-950/40 border border-rose-900/60 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        {/* Composer em pílula: + ferramentas reais, microfone e enviar */}
        <div className="relative rounded-[1.75rem] border border-white/[0.09] bg-[#151922] p-2 shadow-xl transition focus-within:border-brand-400/50">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            multiple
          />
          <textarea
            ref={textareaRef}
            rows={1}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label="Mensagem para a Ella Ribeiro"
            className="ella-chat-textarea max-h-[220px] min-h-[52px] w-full resize-none bg-transparent px-3 pb-2 pt-2 text-base leading-relaxed text-slate-100 placeholder-slate-500 focus:outline-none"
          />

          <div className="flex items-center justify-between px-1">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsToolsOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={isToolsOpen}
                aria-label="Abrir ferramentas"
                className="flex h-11 w-11 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/[0.07] hover:text-white"
              >
                {isUploading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-brand-400" />
                ) : (
                  <Plus className={`h-5 w-5 transition-transform ${isToolsOpen ? 'rotate-45' : ''}`} />
                )}
              </button>

              {isToolsOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Fechar ferramentas"
                    className="fixed inset-0 z-40 bg-black/50 sm:hidden"
                    onClick={() => setIsToolsOpen(false)}
                  />
                  <div
                    role="menu"
                    aria-label="Ferramentas da Ella"
                    className="fixed inset-x-3 bottom-3 z-50 rounded-3xl border border-white/10 bg-[#141822] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-full sm:left-0 sm:mb-2 sm:w-80 sm:rounded-2xl sm:pb-2"
                  >
                    <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Ferramentas
                    </div>
                    {[
                      {
                        icon: Paperclip,
                        title: 'Anexar arquivo (texto ou PDF)',
                        desc: 'Texto, código e PDF com texto a Ella lê na conversa. Imagem ela ainda não lê.',
                        action: () => fileInputRef.current?.click(),
                        disabled: isUploading || isStreaming,
                      },
                      {
                        icon: Mic,
                        title: isListening ? 'Parar ditado' : 'Ditar por voz',
                        desc: 'Fale em português e o texto entra no composer.',
                        action: toggleListening,
                        disabled: isStreaming,
                      },
                      ...(onOpenVoiceMode
                        ? [{
                            icon: AudioLines,
                            title: 'Conversar por voz',
                            desc: 'Modo de voz com a Ella, falando e ouvindo.',
                            action: onOpenVoiceMode,
                            disabled: isStreaming,
                          }]
                        : []),
                      ...(onOpenMemories
                        ? [{
                            icon: Brain,
                            title: 'Memórias',
                            desc: 'O que a Ella guarda sobre você, sob seu controle.',
                            action: onOpenMemories,
                            disabled: false,
                          }]
                        : []),
                      ...(onOpenProjects
                        ? [{
                            icon: FolderKanban,
                            title: 'Projetos',
                            desc: 'Contexto organizado por projeto nas conversas.',
                            action: onOpenProjects,
                            disabled: false,
                          }]
                        : []),
                    ].map((tool) => (
                      <button
                        key={tool.title}
                        type="button"
                        role="menuitem"
                        disabled={tool.disabled}
                        onClick={() => {
                          setIsToolsOpen(false);
                          tool.action();
                        }}
                        className="flex min-h-11 w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <tool.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" />
                        <span>
                          <span className="block text-sm font-medium text-white">{tool.title}</span>
                          <span className="mt-0.5 block text-xs leading-snug text-slate-400">{tool.desc}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWebSearch((v) => !v)}
                aria-pressed={webSearch}
                aria-label={webSearch ? 'Desativar pesquisa na web' : 'Ativar pesquisa na web'}
                title={webSearch ? 'Pesquisa na web ativada: a Ella busca e cita fontes' : 'Pesquisar na web e citar fontes'}
                className={`flex h-11 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition ${
                  webSearch
                    ? 'bg-brand-500/20 text-brand-300 border border-brand-500/40'
                    : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                <Globe className="h-4 w-4" />
                <span className="hidden sm:inline">Web</span>
              </button>
              <button
                type="button"
                onClick={toggleListening}
                disabled={isStreaming}
                aria-label={isListening ? 'Parar gravação' : 'Ditar por voz'}
                title={isListening ? 'Parar gravação' : 'Ditar por voz (pt-BR)'}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                  isListening
                    ? 'animate-pulse border border-rose-500/40 bg-rose-500/20 text-rose-300'
                    : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  aria-label="Interromper resposta"
                  title="Interromper resposta"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-950 shadow-md transition hover:bg-slate-200 active:scale-95"
                >
                  <Square className="h-4 w-4 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!content.trim() && attachments.length === 0}
                  aria-label="Enviar mensagem"
                  title="Enviar mensagem"
                  className={`flex h-11 w-11 items-center justify-center rounded-full shadow-sm transition active:scale-95 ${
                    content.trim() || attachments.length > 0
                      ? 'bg-brand-400 text-slate-950 hover:bg-brand-300'
                      : 'cursor-not-allowed bg-white/[0.06] text-slate-500'
                  }`}
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-2 text-center text-[11px] text-slate-500">
          Ella Ribeiro pode cometer erros. Verifique informações importantes.
        </div>
      </div>
    </div>
  );
};
