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
} from 'lucide-react';
import { AttachmentInfo } from '../types';
import { api } from '../services/api';

interface ChatInputProps {
  onSendMessage: (content: string, attachments: AttachmentInfo[], webSearch: boolean) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  placeholder?: string;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isStreaming,
  onStopStreaming,
  placeholder = 'Pergunte qualquer coisa para Ella Ribeiro...',
}) => {
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<AttachmentInfo[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    onSendMessage(content.trim(), attachments, webSearchEnabled);
    setContent('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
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
    <div className="p-4 bg-gradient-to-t from-[#0b0f19] via-[#0b0f19] to-transparent">
      <div className="max-w-3xl mx-auto">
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

        {/* Caixa de Entrada Estilo GPT com Identidade Decode Analytics */}
        <div className="relative rounded-3xl bg-[#131929] border border-slate-700/80 focus-within:border-brand-500/80 shadow-2xl transition-all duration-200 flex flex-col p-2 sm:p-3">
          <textarea
            ref={textareaRef}
            rows={1}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full bg-transparent px-3 pt-1 pb-2 text-sm text-slate-100 placeholder-slate-400 resize-none focus:outline-none min-h-[46px] max-h-[220px] leading-relaxed"
          />

          <div className="flex items-center justify-between pt-1 px-1">
            {/* Ferramentas Estilo GPT (Pesquisa Web / Anexo / Ações Rápidas) */}
            <div className="flex items-center gap-1.5">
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
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5 text-xs"
                title="Anexar documentos, arquivos ou código"
              >
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
                ) : (
                  <Paperclip className="w-4 h-4" />
                )}
                <span className="hidden sm:inline font-medium">Anexar</span>
              </button>

              {/* Botão de Pesquisa Web Integrada (Igual ao ChatGPT Search) */}
              <button
                type="button"
                onClick={() => setWebSearchEnabled(!webSearchEnabled)}
                className={`p-2 rounded-xl transition flex items-center gap-1.5 text-xs font-medium ${
                  webSearchEnabled
                    ? 'bg-brand-600/20 text-brand-300 border border-brand-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
                title="Ativar busca em tempo real na internet"
              >
                <Globe className={`w-4 h-4 ${webSearchEnabled ? 'text-brand-400' : ''}`} />
                <span className="hidden sm:inline">Pesquisa</span>
              </button>
            </div>

            {/* Botão Enviar / Parar Streaming */}
            <div className="flex items-center gap-2">
              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  className="w-9 h-9 rounded-2xl bg-white hover:bg-slate-200 text-slate-900 transition flex items-center justify-center shadow-lg active:scale-95"
                  title="Interromper geração"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!content.trim() && attachments.length === 0}
                  className={`w-9 h-9 rounded-2xl transition flex items-center justify-center shadow-md active:scale-95 ${
                    content.trim() || attachments.length > 0
                      ? 'bg-white text-slate-900 hover:bg-slate-200 shadow-brand-900/30'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                  title="Enviar mensagem"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-2.5 text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
          <Sparkles className="w-3 h-3 text-brand-400" />
          <span>Ella Ribeiro pode cometer erros. Verifique informações importantes.</span>
        </div>
      </div>
    </div>
  );
};
