import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, X, Square, Loader2, Sparkles } from 'lucide-react';
import { AttachmentInfo } from '../types';
import { api } from '../services/api';

interface ChatInputProps {
  onSendMessage: (content: string, attachments: AttachmentInfo[]) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  placeholder?: string;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isStreaming,
  onStopStreaming,
  placeholder = 'Converse com Ella Ribeiro... (Enter para enviar, Shift+Enter para quebrar linha)',
}) => {
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<AttachmentInfo[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        200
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
    onSendMessage(content.trim(), attachments);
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
    <div className="p-4 bg-[#0b0f19] border-t border-slate-800/80">
      <div className="max-w-3xl mx-auto">
        {/* Lista de Anexos Prontos */}
        {attachments.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-2">
            {attachments.map((att, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-slate-900 border border-brand-500/30 text-slate-200 text-xs px-2.5 py-1.5 rounded-xl shadow-sm"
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

        <div className="relative rounded-2xl bg-[#121826] border border-slate-700/80 focus-within:border-brand-500/80 shadow-xl transition-all duration-200 flex flex-col">
          <textarea
            ref={textareaRef}
            rows={1}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full bg-transparent p-3.5 pr-24 text-sm text-slate-100 placeholder-slate-500 resize-none focus:outline-none min-h-[50px] max-h-[200px]"
          />

          <div className="flex items-center justify-between p-2 pt-0 px-3">
            {/* Botão de Upload */}
            <div className="flex items-center gap-1">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                multiple
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading || isStreaming}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition flex items-center gap-1.5 text-xs"
                title="Anexar arquivos ou código"
              >
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
                ) : (
                  <Paperclip className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">Anexar</span>
              </button>
            </div>

            {/* Botão Enviar / Parar */}
            <div>
              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  className="p-2 rounded-xl bg-red-600 hover:bg-red-500 text-white transition flex items-center justify-center shadow-md active:scale-95"
                  title="Interromper geração"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!content.trim() && attachments.length === 0}
                  className={`p-2 rounded-xl transition flex items-center justify-center shadow-md active:scale-95 ${
                    content.trim() || attachments.length > 0
                      ? 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white hover:from-brand-500 hover:to-indigo-500 shadow-brand-900/30'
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

        <div className="mt-2 text-center text-[11px] text-slate-500">
          Ella Ribeiro pode cometer erros. Verifique informações essenciais e diretrizes de projeto.
        </div>
      </div>
    </div>
  );
};
