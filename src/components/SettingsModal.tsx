import React, { useEffect, useState } from 'react';
import { X, Brain, Download, LogOut, Trash2, Volume2, Loader2, Check } from 'lucide-react';
import { AppSettings, ModelInfo, User } from '../types';
import { api } from '../services/api';
import { ELLA_MODES, modeFromSettings, modelIdForMode } from '../services/modes';
import { ELLA_VOICES, getVoice, setVoice, speak, type EllaVoice } from '../services/voice';
import { ELLA_AVATAR } from '../assets/ellaAvatar';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: AppSettings;
  models: ModelInfo[];
  onSettingsUpdated: (newSettings: AppSettings) => void;
  onOpenMemories: () => void;
  currentUser?: User | null;
  onLogout?: () => void;
  onAccountDeleted?: () => void;
  onOpenLegal?: (tab?: 'privacy' | 'terms' | 'consumer' | 'licenses') => void;
  onResetCookies?: () => void;
}

const inputCls =
  'w-full bg-[#1c1c1e] border border-white/5 rounded-2xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500';
const labelCls = 'block text-xs font-medium text-slate-400 mb-1.5';

function OptionRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`rounded-full px-3 py-1.5 text-xs transition ${
              value === opt
                ? 'bg-white text-slate-950 font-semibold'
                : 'bg-white/[0.05] text-slate-300 hover:bg-white/10'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  models,
  onSettingsUpdated,
  onOpenMemories,
  currentUser,
  onLogout,
  onAccountDeleted,
  onOpenLegal,
  onResetCookies,
}) => {
  const [settings, setSettings] = useState<AppSettings>(currentSettings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [voice, setVoiceState] = useState<EllaVoice>(getVoice());
  const [testingVoice, setTestingVoice] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSettings(currentSettings);
      setVoiceState(getVoice());
      setError('');
      setSaved(false);
    }
  }, [isOpen, currentSettings]);

  if (!isOpen) return null;

  const patch = (partial: Partial<AppSettings>) =>
    setSettings((prev) => ({ ...prev, ...partial }));

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await api.updateSettings(settings);
      onSettingsUpdated(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar as configurações.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestVoice = (v: EllaVoice) => {
    setVoiceState(v);
    setVoice(v);
    patch({ voice_name: v });
    setTestingVoice(true);
    setError('');
    speak(`Olá! Eu sou a Ella Ribeiro, e esta é a voz ${v}.`, {
      onEnd: () => setTestingVoice(false),
      onError: (e) => {
        setTestingVoice(false);
        setError(e.message);
      },
    });
  };

  const handleExport = async () => {
    setExporting(true);
    setError('');
    try {
      await api.exportAllUserData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao exportar seus dados.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !confirm(
        'Excluir sua conta e TODOS os dados (conversas, memórias, projetos e configurações) permanentemente? Isso não tem volta.',
      )
    ) {
      return;
    }
    setDeleting(true);
    setError('');
    try {
      await api.deleteAllUserData();
      onClose();
      onAccountDeleted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao excluir a conta.');
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configurações da Ella Ribeiro"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-[#090b0e] border border-white/10 rounded-none sm:rounded-[32px] w-full max-w-lg h-full sm:h-[88vh] flex flex-col shadow-2xl overflow-hidden text-slate-200">
        <div className="p-4 sm:p-5 flex items-center justify-between border-b border-white/[0.06]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
            Configurações
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-7">
          {/* Conta */}
          <section>
            <div className="flex items-center gap-3">
              {currentUser?.avatar_url ? (
                <img src={currentUser.avatar_url} alt="" className="w-11 h-11 rounded-full object-cover" />
              ) : (
                <img src={ELLA_AVATAR} alt="" className="w-11 h-11 rounded-full object-cover" />
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{currentUser?.name}</p>
                <p className="text-xs text-slate-400 truncate">{currentUser?.email}</p>
              </div>
              <span className="ml-auto flex items-center gap-1.5">
                {currentUser?.plan === 'pro' && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide bg-brand-500/20 text-brand-300 px-2 py-1 rounded-full">
                    Pro
                  </span>
                )}
                {currentUser?.role === 'admin' && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide bg-amber-500/20 text-amber-300 px-2 py-1 rounded-full">
                    Admin
                  </span>
                )}
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Plano atual:{' '}
              <span className="font-semibold text-white">
                {currentUser?.plan === 'pro' ? 'Pro' : 'Grátis'}
              </span>
              {currentUser?.plan === 'pro'
                ? ' — mensagens sem limite diário.'
                : ' — 50 mensagens por dia, renova à meia-noite (Brasília).'}
            </p>
            <div className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
              <p className="text-xs font-semibold text-white">Instalar a Ella no iPhone</p>
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-slate-400">
                <li>Abra este site no Safari.</li>
                <li>Toque em Compartilhar (quadrado com seta para cima).</li>
                <li>Toque em “Adicionar à Tela de Início” e confirme.</li>
              </ol>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                Ela abre como app, com ícone próprio. Precisa de internet para conversar — não funciona offline.
              </p>
            </div>
          </section>

          {/* Personalização */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Personalização</h3>
            <div>
              <label className={labelCls} htmlFor="set-name">Como a Ella deve te chamar</label>
              <input
                id="set-name"
                className={inputCls}
                value={settings.user_name}
                onChange={(e) => patch({ user_name: e.target.value })}
                placeholder="Seu nome"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls} htmlFor="set-nick">Apelido</label>
                <input
                  id="set-nick"
                  className={inputCls}
                  value={settings.nickname || ''}
                  onChange={(e) => patch({ nickname: e.target.value })}
                  placeholder="Opcional"
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="set-occ">Profissão</label>
                <input
                  id="set-occ"
                  className={inputCls}
                  value={settings.occupation || ''}
                  onChange={(e) => patch({ occupation: e.target.value })}
                  placeholder="Opcional"
                />
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="set-about">Sobre você</label>
              <textarea
                id="set-about"
                className={`${inputCls} resize-none`}
                rows={2}
                value={settings.about_you || ''}
                onChange={(e) => patch({ about_you: e.target.value })}
                placeholder="Interesses, valores ou preferências que a Ella deve considerar…"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="set-instructions">Instruções personalizadas</label>
              <textarea
                id="set-instructions"
                className={`${inputCls} resize-none`}
                rows={3}
                value={settings.custom_instructions}
                onChange={(e) => patch({ custom_instructions: e.target.value })}
                placeholder="Ex.: prefiro explicações concisas, com exemplos em Rust e TypeScript…"
              />
            </div>
            <OptionRow label="Tom" value={settings.tone_style} options={['Padrão', 'Amigável', 'Profissional', 'Objetivo', 'Descontraído']} onChange={(v) => patch({ tone_style: v })} />
            <OptionRow label="Calor" value={settings.warmth} options={['Padrão', 'Direto', 'Acolhedor', 'Muito caloroso']} onChange={(v) => patch({ warmth: v })} />
            <OptionRow label="Emojis" value={settings.emoji_usage} options={['Padrão', 'Nenhum', 'Moderado', 'Frequente']} onChange={(v) => patch({ emoji_usage: v })} />
            <OptionRow label="Detalhe das respostas" value={settings.visual_responses} options={['Padrão', 'Conciso', 'Detalhado']} onChange={(v) => patch({ visual_responses: v })} />
          </section>

          {/* Modo padrão (linguagem humana, sem nome de modelo/provedor) */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Modo padrão de resposta</h3>
            <div className="space-y-2">
              {ELLA_MODES.map((mode) => {
                const isSelected =
                  modeFromSettings(settings.default_model, settings.temperature, models) === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      patch({
                        default_model: modelIdForMode(mode, models),
                        temperature: mode.temperature,
                      })
                    }
                    className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                      isSelected
                        ? 'border-brand-500/50 bg-brand-500/10'
                        : 'border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="flex items-center justify-between text-sm font-medium text-white">
                      {mode.label}
                      {isSelected && <Check className="h-4 w-4 text-brand-300" />}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-400">{mode.description}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Você pode trocar o modo a qualquer momento no topo da conversa.
            </p>
          </section>

          {/* Memória */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Memória</h3>
            <label className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] border border-white/[0.06] px-4 py-3 cursor-pointer">
              <span className="text-sm text-slate-200">
                Usar minhas memórias nas conversas
                <span className="block text-xs text-slate-400 mt-0.5">A Ella considera o que você salvou ao responder.</span>
              </span>
              <input
                type="checkbox"
                checked={settings.memory_enabled}
                onChange={(e) => patch({ memory_enabled: e.target.checked })}
                className="w-5 h-5 accent-brand-500"
              />
            </label>
            <button
              type="button"
              onClick={onOpenMemories}
              className="flex w-full items-center gap-2 rounded-2xl bg-white/[0.03] border border-white/[0.06] px-4 py-3 text-sm text-slate-200 hover:bg-white/[0.06] transition"
            >
              <Brain className="w-4 h-4 text-brand-300" /> Ver e gerenciar memórias salvas
            </button>
          </section>

          {/* Voz */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Voz da Ella</h3>
            <div className="flex flex-wrap gap-2">
              {ELLA_VOICES.map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={testingVoice}
                  onClick={() => handleTestVoice(v)}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs transition ${
                    voice === v ? 'bg-white text-slate-950 font-semibold' : 'bg-white/[0.05] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {testingVoice && voice === v ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
                  {v}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500">Toque numa voz para ouvir a amostra real dela.</p>
          </section>

          {/* Dados */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Seus dados</h3>
            <button
              type="button"
              disabled={exporting}
              onClick={handleExport}
              className="flex w-full items-center gap-2 rounded-2xl bg-white/[0.03] border border-white/[0.06] px-4 py-3 text-sm text-slate-200 hover:bg-white/[0.06] transition disabled:opacity-50"
            >
              {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-brand-300" />}
              Exportar meus dados (JSON)
            </button>
            <button
              type="button"
              onClick={onResetCookies}
              className="flex w-full items-center gap-2 rounded-2xl bg-white/[0.03] border border-white/[0.06] px-4 py-3 text-sm text-slate-200 hover:bg-white/[0.06] transition"
            >
              Redefinir preferências de cookies
            </button>
            <div className="flex gap-4 px-1 pt-1 text-xs">
              <button type="button" onClick={() => onOpenLegal?.('privacy')} className="text-brand-300 underline underline-offset-2">Privacidade</button>
              <button type="button" onClick={() => onOpenLegal?.('terms')} className="text-brand-300 underline underline-offset-2">Termos de uso</button>
            </div>
          </section>

          {/* Conta: sair / excluir */}
          <section className="space-y-3 pb-2">
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center gap-2 rounded-2xl bg-white/[0.03] border border-white/[0.06] px-4 py-3 text-sm text-slate-200 hover:bg-white/[0.06] transition"
            >
              <LogOut className="w-4 h-4" /> Sair da conta
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDeleteAccount}
              className="flex w-full items-center gap-2 rounded-2xl border border-rose-900/60 bg-rose-950/30 px-4 py-3 text-sm text-rose-300 hover:bg-rose-950/50 transition disabled:opacity-50"
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              Excluir conta e todos os dados
            </button>
            <p className="text-center text-[11px] text-slate-500">
              Ella Ribeiro · Decode Analytics · criada por Kaique Aurélio
            </p>
          </section>
        </div>

        <div className="border-t border-white/[0.06] p-4">
          {error && (
            <p role="alert" className="mb-3 rounded-xl border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : null}
            {saved ? 'Salvo na sua conta' : 'Salvar configurações'}
          </button>
        </div>
      </div>
    </div>
  );
};
