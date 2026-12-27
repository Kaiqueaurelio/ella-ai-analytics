import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldAlert,
  AlertTriangle,
  User,
  Clock,
  CheckCircle,
  XCircle,
  Filter,
  Search,
  ExternalLink,
  RefreshCw,
  Sparkles,
  Bot,
  Send,
} from 'lucide-react';
import { AuditLog, User as UserModel } from '../types';
import { api } from '../services/api';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<UserModel[]>([]);
  const [activeTab, setActiveTab] = useState<'audit' | 'users' | 'ai-tester'>('audit');
  const [isLoading, setIsLoading] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');

  // Estados para Auditoria Assistida por IA (AI Gateway Assessor)
  const [evaluatingLogId, setEvaluatingLogId] = useState<string | null>(null);
  const [customMsgInput, setCustomMsgInput] = useState('');
  const [customUserEmail, setCustomUserEmail] = useState('');
  const [isAssessingCustom, setIsAssessingCustom] = useState(false);
  const [customAssessmentResult, setCustomAssessmentResult] = useState<{
    violation_detected: boolean;
    severity: string;
    policy_category: string;
    ai_explanation: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [logsData, usersData] = await Promise.all([
        api.listAuditLogs(),
        api.listAllUsers(),
      ]);
      setLogs(logsData);
      setUsers(usersData);
    } catch (err: any) {
      console.error('Erro ao carregar auditoria admin:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const [planBusyId, setPlanBusyId] = useState<string | null>(null);

  const handleTogglePlan = async (user: UserModel) => {
    const next = user.plan === 'pro' ? 'free' : 'pro';
    setPlanBusyId(user.id);
    setError('');
    try {
      const updated = await api.setUserPlan(user.id, next);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err: any) {
      setError(err.message || 'Falha ao alterar o plano.');
    } finally {
      setPlanBusyId(null);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: 'reviewed' | 'dismissed') => {
    try {
      await api.updateAuditStatus(id, newStatus);
      setLogs((prev) =>
        prev.map((log) => (log.id === id ? { ...log, status: newStatus } : log))
      );
    } catch (err: any) {
      setError(err.message || 'Falha na operação.');
    }
  };

  const handleAiAssessLog = async (log: AuditLog) => {
    setEvaluatingLogId(log.id);
    try {
      const result = await api.assessPolicyViolation({
        log_id: log.id,
        content: log.content,
        user_email: log.user_email,
        user_name: log.user_name,
      });

      setLogs((prev) =>
        prev.map((l) =>
          l.id === log.id
            ? {
                ...l,
                ai_assessment: result.ai_explanation,
                severity: (result.severity as any) || l.severity,
                flag_reason: result.policy_category || l.flag_reason,
              }
            : l
        )
      );
    } catch (err: any) {
      setError(err.message || 'Falha na operação.');
    } finally {
      setEvaluatingLogId(null);
    }
  };

  const handleAssessCustomMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMsgInput.trim()) return;

    setIsAssessingCustom(true);
    setCustomAssessmentResult(null);
    try {
      const result = await api.assessPolicyViolation({
        content: customMsgInput.trim(),
        user_email: customUserEmail.trim() || undefined,
        user_name: customUserEmail ? customUserEmail.split('@')[0] : 'Usuário Sob Análise',
      });
      setCustomAssessmentResult(result);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Falha na operação.');
    } finally {
      setIsAssessingCustom(false);
    }
  };

  if (!isOpen) return null;

  const filteredLogs = logs.filter((log) => {
    if (filterSeverity !== 'all' && log.severity !== filterSeverity) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        log.content.toLowerCase().includes(term) ||
        log.flag_reason.toLowerCase().includes(term) ||
        (log.user_email && log.user_email.toLowerCase().includes(term))
      );
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
      {error && <p role="alert" className="fixed left-1/2 top-4 z-[130] -translate-x-1/2 rounded-xl border border-rose-900/60 bg-rose-950 px-4 py-2 text-xs text-rose-200 shadow-2xl">{error}</p>}
      <div className="bg-[#0e1322] border border-slate-700/80 rounded-3xl w-full max-w-5xl h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Topo do Painel de Administração */}
        <div className="p-5 border-b border-slate-800 bg-[#12182c] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  PAINEL ADMINISTRATIVO — AUDITORIA E SEGURANÇA
                </h2>
                <span className="text-[10px] bg-brand-500/20 text-brand-300 font-mono px-2 py-0.5 rounded-full">
                  Decode Analytics
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Central de Moderação de Kaique Aurélio: revise mensagens sinalizadas, usuários e explicações de IA.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              disabled={isLoading}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Recarregar dados"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Abas e Filtros */}
        <div className="px-6 py-3 border-b border-slate-800 bg-[#0d111e] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('audit')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'audit'
                  ? 'bg-brand-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              Mensagens Sinalizadas ({logs.length})
            </button>
            <button
              onClick={() => setActiveTab('ai-tester')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'ai-tester'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-300" />
              Submeter Mensagem (AI Gateway)
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'users'
                  ? 'bg-brand-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              Usuários ({users.length})
            </button>
          </div>

          {activeTab === 'audit' && (
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Pesquisar violações..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-[#141b2e] border border-slate-700/80 rounded-xl pl-8 pr-3 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 w-48 sm:w-60"
                />
              </div>

              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value)}
                className="bg-[#141b2e] border border-slate-700/80 rounded-xl px-2.5 py-1 text-xs text-white focus:outline-none focus:border-brand-500"
              >
                <option value="all">Todas as Gravidades</option>
                <option value="high">Alta Gravidade</option>
                <option value="medium">Média Gravidade</option>
                <option value="low">Baixa Gravidade</option>
              </select>
            </div>
          )}
        </div>

        {/* Conteúdo das Abas */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#0a0e19]">
          {activeTab === 'audit' ? (
            <div>
              {filteredLogs.length === 0 ? (
                <div className="text-center py-16">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">Nenhuma violação registrada no momento</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Todas as interações dos usuários estão em conformidade com as diretrizes e termos de uso.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredLogs.map((log) => {
                    const isHigh = log.severity === 'high';
                    const isEvaluating = evaluatingLogId === log.id;

                    return (
                      <div
                        key={log.id}
                        className={`p-4 rounded-2xl border transition ${
                          isHigh
                            ? 'bg-red-950/20 border-red-800/50'
                            : 'bg-slate-900/60 border-slate-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                                isHigh
                                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              }`}
                            >
                              {log.flag_reason}
                            </span>
                            <span className="text-xs text-slate-300 flex items-center gap-1 font-medium">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              {log.user_name || 'Usuário Anônimo'} ({log.user_email || 'Sem email'})
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-400">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{new Date(log.created_at).toLocaleString('pt-BR')}</span>
                          </div>
                        </div>

                        {/* Mensagem Sinalizada do Usuário */}
                        <div className="bg-[#0d121f] border border-slate-800/80 rounded-xl p-3 text-xs text-slate-200 font-mono whitespace-pre-wrap break-words">
                          "{log.content}"
                        </div>

                        {/* Avaliação Explicativa da IA (AI Gateway Assessor) */}
                        {log.ai_assessment && (
                          <div className="mt-3 p-3 rounded-xl bg-purple-950/30 border border-purple-800/40 text-xs">
                            <div className="flex items-center gap-1.5 font-semibold text-purple-300 mb-1">
                              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                              Explicação da IA (AI Gateway Policy Assessor):
                            </div>
                            <p className="text-slate-300 leading-relaxed font-sans">
                              {log.ai_assessment}
                            </p>
                          </div>
                        )}

                        {/* Barra de Ações: Resolver / Explicar com IA / Descartar */}
                        <div className="mt-3 flex flex-wrap items-center justify-between pt-2 border-t border-slate-800/50 text-xs gap-2">
                          <div className="text-[11px] text-slate-400">
                            Status:{' '}
                            <span
                              className={`font-semibold ${
                                log.status === 'reviewed'
                                  ? 'text-emerald-400'
                                  : log.status === 'dismissed'
                                  ? 'text-slate-400'
                                  : 'text-amber-400'
                              }`}
                            >
                              {log.status === 'reviewed'
                                ? 'Resolvido / Revisado'
                                : log.status === 'dismissed'
                                ? 'Descartado'
                                : 'Pendente de Revisão'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Botão de Avaliar com IA */}
                            <button
                              onClick={() => handleAiAssessLog(log)}
                              disabled={isEvaluating}
                              className="px-3 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 transition flex items-center gap-1"
                              title="Avaliar violação de diretrizes usando o AI Gateway"
                            >
                              <Sparkles className={`w-3.5 h-3.5 ${isEvaluating ? 'animate-spin' : ''}`} />
                              {isEvaluating ? 'Avaliando IA...' : 'Explicar com IA'}
                            </button>

                            {/* Botão Marcar como Resolvido */}
                            <button
                              onClick={() => handleUpdateStatus(log.id, 'reviewed')}
                              className={`px-3 py-1 rounded-lg transition flex items-center gap-1 font-medium ${
                                log.status === 'reviewed'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30'
                              }`}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              {log.status === 'reviewed' ? 'Resolvido' : 'Marcar como Resolvido'}
                            </button>

                            {/* Descartar Alerta */}
                            <button
                              onClick={() => handleUpdateStatus(log.id, 'dismissed')}
                              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                            >
                              Descartar
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : activeTab === 'ai-tester' ? (
            /* Submeter Mensagem para Avaliação no AI Gateway */
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="bg-[#121826] border border-slate-800 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Avaliar Mensagem via AI Gateway</h3>
                    <p className="text-xs text-slate-400">
                      Submeta qualquer mensagem de usuário para o modelo analisar potenciais violações de política e gerar uma explicação detalhada.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleAssessCustomMessage} className="space-y-4 mt-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                      Email do Usuário (opcional):
                    </label>
                    <input
                      type="email"
                      value={customUserEmail}
                      onChange={(e) => setCustomUserEmail(e.target.value)}
                      placeholder="ex: usuario@empresa.com"
                      className="w-full bg-[#182136] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                      Conteúdo da Mensagem para Auditoria:
                    </label>
                    <textarea
                      rows={4}
                      value={customMsgInput}
                      onChange={(e) => setCustomMsgInput(e.target.value)}
                      placeholder="Cole aqui o texto ou prompt enviado pelo usuário para avaliar violação de termos e políticas..."
                      className="w-full bg-[#182136] border border-slate-700 rounded-xl p-3.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isAssessingCustom || !customMsgInput.trim()}
                    className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Sparkles className={`w-4 h-4 ${isAssessingCustom ? 'animate-spin' : ''}`} />
                    {isAssessingCustom ? 'Processando no AI Gateway...' : 'Submeter e Avaliar com IA'}
                  </button>
                </form>
              </div>

              {/* Resultado da Análise da IA */}
              {customAssessmentResult && (
                <div className="bg-[#121826] border border-purple-500/40 rounded-2xl p-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full ${
                          customAssessmentResult.violation_detected
                            ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        }`}
                      >
                        {customAssessmentResult.violation_detected
                          ? 'Violação Detectada'
                          : 'Conforme com as Diretrizes'}
                      </span>
                      <span className="text-xs text-slate-400">
                        Gravidade:{' '}
                        <span className="font-semibold text-white uppercase">
                          {customAssessmentResult.severity}
                        </span>
                      </span>
                    </div>
                    <span className="text-xs text-purple-400 font-semibold">
                      {customAssessmentResult.policy_category}
                    </span>
                  </div>

                  <div className="mt-4">
                    <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                      <Bot className="w-4 h-4 text-purple-400" />
                      Explicação do Modelo (AI Gateway):
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed bg-[#0e1320] p-4 rounded-xl border border-slate-800/80">
                      {customAssessmentResult.ai_explanation}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // Lista de Usuários
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    {u.avatar_url ? (
                      <img
                        src={u.avatar_url}
                        alt={u.name}
                        className="w-10 h-10 rounded-full object-cover border border-brand-500/30"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-brand-700 flex items-center justify-center text-white font-bold text-sm">
                        {u.name.charAt(0)}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-xs text-white">{u.name}</span>
                        {u.role === 'admin' && (
                          <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded-full font-semibold">
                            ADMIN
                          </span>
                        )}
                        <span
                          className={
                            u.plan === 'pro'
                              ? 'text-[10px] bg-brand-500/20 text-brand-300 border border-brand-500/30 px-1.5 py-0.5 rounded-full font-semibold'
                              : 'text-[10px] bg-slate-500/15 text-slate-400 border border-slate-500/25 px-1.5 py-0.5 rounded-full font-semibold'
                          }
                        >
                          {u.plan === 'pro' ? 'PRO' : 'GRÁTIS'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">{u.email}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Via {u.provider.toUpperCase()} • Desde {new Date(u.created_at).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={planBusyId === u.id}
                    onClick={() => handleTogglePlan(u)}
                    className="shrink-0 rounded-full border border-brand-500/40 bg-brand-500/10 px-3 py-1.5 text-[11px] font-semibold text-brand-300 transition hover:bg-brand-500/20 disabled:opacity-50"
                  >
                    {planBusyId === u.id
                      ? 'Salvando…'
                      : u.plan === 'pro'
                        ? 'Voltar p/ Grátis'
                        : 'Promover a Pro'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
