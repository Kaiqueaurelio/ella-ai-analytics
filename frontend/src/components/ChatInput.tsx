import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Paperclip,
  X,
  Square,
  Loader2,
  Globe,
  Sparkles,
  Search,
  Code2,
  FileSearch,
  Mic,
  MicOff,
  AudioLines,
} from 'lucide-react';
import { AttachmentInfo } from '../types';
import { api } from '../services/api';

interface ChatInputProps {
  onSendMessage: (content: string, attachments: AttachmentInfo[], webSearch: boolean) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  placeholder?: string;
  onOpenVoiceMode?: () => void;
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
  placeholder = 'Pergunte qualquer coisa para Ella Ribeiro...',
  onOpenVoiceMode,
}) => {
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<AttachmentInfo[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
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
      alert(
        'O seu navegador não possui suporte nativo para ditado por voz. Recomendamos o Google Chrome, Edge ou Safari.'
      );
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    if ((!content.trim() && attachments.length === 0) || isStreaming) return;
    if (content.length > MAX_TEXT_LENGTH) {
      alert('Sua mensagem excede o limite máximo permitido de 50.000 caracteres por segurança.');
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    onSendMessage(content.trim(), attachments, webSearchEnabled);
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
        alert(`O arquivo "${file.name}" excede o tamanho máximo permitido de 15 MB.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (BLOCKED_EXTENSIONS.includes(ext)) {
        alert(
          `O envio de arquivos com a extensão ".${ext}" não é permitido por diretrizes de segurança.`
        );
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    }

    setIsUploading(true);
    try {
      const uploaded = await api.uploadFiles(e.target.files);
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (err: any) {
      alert(`Falha no upload do arquivo: ${err.message}`);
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
        {/* Botão de Interromper Geração Estilo ChatGPT / Gemini */}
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
                  ({(att.size_bytes / 1024).toFixed(1)} KB)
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

        {/* Caixa de Entrada Estilo GPT / Gemini */}
        <div className="relative rounded-2xl bg-[#181c24] border border-white/[0.08] focus-within:border-white/20 shadow-xl transition duration-150 flex flex-col p-2 sm:p-2.5">
          <textarea
            ref={textareaRef}
            rows={1}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="ella-chat-textarea w-full bg-transparent px-3 pt-2 pb-3 text-base text-slate-100 placeholder-slate-400 resize-none focus:outline-none min-h-[88px] max-h-[220px] leading-relaxed"
          />

          <div className="flex items-center justify-between pt-1 px-1">
            {/* Ferramentas Estilo GPT / Gemini */}
            <div className="flex items-center gap-1">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                multiple
              />
              
              {/* Botão Anexar Arquivos */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading || isStreaming}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition flex items-center gap-1.5 text-xs"
                title="Anexar documentos ou código"
              >
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
                ) : (
                  <Paperclip className="w-4 h-4" />
                )}
                <span className="hidden sm:inline font-medium">Anexar</span>
              </button>

              {/* Botão de Pesquisa Web Integrada */}
              <button
                type="button"
                onClick={() => setWebSearchEnabled(!webSearchEnabled)}
                className={`p-1.5 rounded-lg transition flex items-center gap-1.5 text-xs font-medium ${
                  webSearchEnabled
                    ? 'bg-white/10 text-white border border-white/20 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
                title="Ativar busca em tempo real na internet"
              >
                <Globe className={`w-4 h-4 ${webSearchEnabled ? 'text-sky-400' : ''}`} />
                <span className="hidden sm:inline">Pesquisa</span>
              </button>

              {/* Botão de Ditado por Voz */}
              <button
                type="button"
                onClick={toggleListening}
                disabled={isStreaming}
                className={`p-1.5 rounded-lg transition flex items-center gap-1.5 text-xs font-medium ${
                  isListening
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
                title={isListening ? 'Parar gravação' : 'Falar por voz (reconhecimento pt-BR)'}
                aria-label={isListening ? 'Parar gravação' : 'Gravar áudio'}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4 text-rose-400" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">
                  {isListening ? 'Ouvindo...' : 'Voz'}
                </span>
              </button>
            </div>

            {/* Botão Enviar / Parar Streaming estilo Pill GPT */}
            <div className="flex items-center gap-2">
              {onOpenVoiceMode && !isStreaming && (
                <button
                  type="button"
                  onClick={onOpenVoiceMode}
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white transition flex items-center justify-center active:scale-95"
                  title="Conversar por voz com a Ella"
                  aria-label="Abrir modo de voz"
                >
                  <AudioLines className="w-4 h-4" />
                </button>
              )}
              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  className="w-8 h-8 rounded-xl bg-white hover:bg-slate-200 text-slate-950 transition flex items-center justify-center shadow-md active:scale-95"
                  title="Interromper geração"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!content.trim() && attachments.length === 0}
                  className={`w-8 h-8 rounded-xl transition flex items-center justify-center shadow-sm active:scale-95 ${
                    content.trim() || attachments.length > 0
                      ? 'bg-white text-slate-950 hover:bg-slate-200'
                      : 'bg-white/[0.06] text-slate-500 cursor-not-allowed'
                  }`}
                  title="Enviar mensagem"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-2 text-center text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
          <span>Ella Ribeiro pode cometer erros. Verifique informações importantes.</span>
        </div>
      </div>
    </div>
  );
};
