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
  const [activeTab, setActiveTab] = useState<'audit' | 'users'>('audit');
  const [isLoading, setIsLoading] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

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

  const handleUpdateStatus = async (id: string, newStatus: 'reviewed' | 'dismissed') => {
    try {
      await api.updateAuditStatus(id, newStatus);
      setLogs((prev) =>
        prev.map((log) => (log.id === id ? { ...log, status: newStatus } : log))
      );
    } catch (err: any) {
      alert(`Erro: ${err.message}`);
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
                Controle central de Kaique Aurélio: monitore pesquisas, tentativas de violação de diretrizes e usuários ativos.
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
              Alertas de Diretrizes ({logs.length})
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'users'
                  ? 'bg-brand-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              Usuários Cadastrados ({users.length})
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
                    Todas as interações dos usuários estão em total conformidade com as diretrizes e termos de uso.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredLogs.map((log) => {
                    const isHigh = log.severity === 'high';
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
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <User className="w-3.5 h-3.5 text-slate-500" />
                              {log.user_name || 'Usuário Anônimo'} ({log.user_email || 'Sem email'})
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{new Date(log.created_at).toLocaleString('pt-BR')}</span>
                          </div>
                        </div>

                        {/* Conteúdo do Prompt que Violou as Diretrizes */}
                        <div className="bg-[#0d121f] border border-slate-800/80 rounded-xl p-3 text-xs text-slate-200 font-mono whitespace-pre-wrap break-words">
                          "{log.content}"
                        </div>

                        {/* Ações do Administrador */}
                        <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-800/50 text-xs">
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
                                ? 'Revisado pelo Admin'
                                : log.status === 'dismissed'
                                ? 'Desconsiderado'
                                : 'Pendente de Revisão'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleUpdateStatus(log.id, 'reviewed')}
                              className="px-3 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 transition flex items-center gap-1"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              Marcar como Revisado
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(log.id, 'dismissed')}
                              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                            >
                              Descartar Alerta
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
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
                      </div>
                      <div className="text-[11px] text-slate-400">{u.email}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Via {u.provider.toUpperCase()} • Desde {new Date(u.created_at).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
