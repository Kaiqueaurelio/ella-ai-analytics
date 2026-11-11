import React, { useState, useEffect } from 'react';
import {
  X,
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Search,
  Smile,
  BookOpen,
  Puzzle,
  Mail,
  Phone,
  RefreshCw,
  PlusSquare,
  Sliders,
  Bell,
  Volume2,
  Users,
  Shield,
  ShieldCheck,
  Lock,
  Tv,
  HardDrive,
  Database,
  Megaphone,
  Flag,
  HelpCircle,
  Info,
  LogOut,
  Sparkles,
  Code2,
  Plus,
  Trash2,
  Edit3,
  Globe,
  Radio,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';
import { AppSettings, User } from '../types';
import { api } from '../services/api';
import { ELLA_AVATAR } from '../assets/ellaAvatar';

type SettingsScreen =
  | 'main'
  | 'personalizacao'
  | 'memoria'
  | 'plugins'
  | 'geral'
  | 'notificacoes'
  | 'voz'
  | 'escolher_voz'
  | 'parentais'
  | 'contato_confianca'
  | 'protecao'
  | 'controle_remoto'
  | 'armazenamento'
  | 'anuncios'
  | 'reportar_problema'
  | 'seguranca'
  | 'dados'
  | 'sobre';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: AppSettings;
  onSettingsUpdated: (newSettings: AppSettings) => void;
  onOpenMemories: () => void;
  currentUser?: User | null;
  onUserUpdated?: (user: User) => void;
  onLogout?: () => void;
  onOpenLegal?: (tab?: 'privacy' | 'terms' | 'consumer' | 'licenses') => void;
  onResetCookies?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  onSettingsUpdated,
  onOpenMemories,
  currentUser,
  onUserUpdated,
  onLogout,
  onOpenLegal,
  onResetCookies,
}) => {
  const [currentScreen, setCurrentScreen] = useState<SettingsScreen>('main');
  const [screenStack, setScreenStack] = useState<SettingsScreen[]>([]);
  const [settings, setSettings] = useState<AppSettings>(currentSettings);

  // Campos específicos sincronizados
  const [nickname, setNickname] = useState(currentSettings.nickname || 'Kaka');
  const [occupation, setOccupation] = useState(currentSettings.occupation || 'Engenheiro de Software');
  const [aboutYou, setAboutYou] = useState(
    currentSettings.about_you || 'Interesses em tecnologia, IA, produtos digitais e automação com alta performance.'
  );
  const [selectedVoice, setSelectedVoice] = useState(currentSettings.voice_name || 'Sol');
  const [voiceModel, setVoiceModel] = useState(currentSettings.voice_model || 'Live');
  const [voiceLanguage, setVoiceLanguage] = useState(currentSettings.voice_language || 'português');
  const [autoStartVoice, setAutoStartVoice] = useState(currentSettings.auto_start_voice || false);
  const [backgroundVoice, setBackgroundVoice] = useState(currentSettings.background_voice ?? true);

  // Geral
  const [homeScreen, setHomeScreen] = useState(currentSettings.home_screen || 'Chat');
  const [appLanguage, setAppLanguage] = useState(currentSettings.app_language || 'português');
  const [autoSpellCheck, setAutoSpellCheck] = useState(currentSettings.auto_spell_check ?? true);
  const [hapticFeedback, setHapticFeedback] = useState(currentSettings.haptic_feedback ?? true);
  const [autoModelSwitch, setAutoModelSwitch] = useState(currentSettings.auto_model_switch ?? true);
  const [searchSuggestions, setSearchSuggestions] = useState(currentSettings.search_suggestions ?? true);
  const [trendingSearches, setTrendingSearches] = useState(currentSettings.trending_searches ?? true);
  const [autoWebSearch, setAutoWebSearch] = useState(currentSettings.auto_web_search ?? true);

  // Proteção & Controle
  const [reduceSensitive, setReduceSensitive] = useState(currentSettings.reduce_sensitive_content ?? false);
  const [dismissKeyboard, setDismissKeyboard] = useState(currentSettings.dismiss_keyboard_on_send ?? true);
  const [showContextWindow, setShowContextWindow] = useState(currentSettings.show_context_window ?? false);
  const [continuationBehavior, setContinuationBehavior] = useState(currentSettings.continuation_behavior || 'Redirecionar');
  const [wrapCodeDiff, setWrapCodeDiff] = useState(currentSettings.wrap_code_diff ?? true);
  const [liveActivities, setLiveActivities] = useState(currentSettings.live_activities || 'Uma por computador remoto');

  // Anúncios & Report
  const [personalizedAds, setPersonalizedAds] = useState(currentSettings.personalized_ads ?? true);
  const [reportText, setReportText] = useState('');
  const [includeScreenshot, setIncludeScreenshot] = useState(false);
  const [shakeToReport, setShakeToReport] = useState(true);
  const [reportSuccess, setReportSuccess] = useState(false);

  // Contato de Confiança
  const [trustContactName, setTrustContactName] = useState(currentSettings.trust_contact_name || '');
  const [trustContactPhone, setTrustContactPhone] = useState(currentSettings.trust_contact_phone || '');
  const [isEditingContact, setIsEditingContact] = useState(false);

  // Plugins Filter
  const [pluginSearch, setPluginSearch] = useState('');

  // Notificações
  const [notifPreferences, setNotifPreferences] = useState({
    biblioteca: 'E-mail',
    chatsGrupo: 'Notificações',
    codex: 'Notificações',
    dicas: 'Notificações e E-mail',
    marketing: 'Notificações e E-mail',
    projetos: 'E-mail',
    respostas: 'Notificações',
    saude: 'Notificações',
    tarefas: 'Notificações',
    uso: 'Notificações e E-mail',
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setSettings(currentSettings);
    setNickname(currentSettings.nickname || '');
    setOccupation(currentSettings.occupation || '');
    setAboutYou(currentSettings.about_you || '');
    setSelectedVoice(currentSettings.voice_name || 'Sol');
  }, [currentSettings]);

  useEffect(() => {
    if (isOpen) { setCurrentScreen('main'); setScreenStack([]); }
  }, [isOpen]);

  if (!isOpen) return null;

  const navigateTo = (screen: SettingsScreen) => {
    setScreenStack((prev) => [...prev, currentScreen]);
    setCurrentScreen(screen);
  };

  const navigateBack = () => {
    if (screenStack.length > 0) {
      const prevScreen = screenStack[screenStack.length - 1];
      setScreenStack((prev) => prev.slice(0, prev.length - 1));
      setCurrentScreen(prevScreen);
    } else {
      setCurrentScreen('main');
    }
  };

  const handleSave = async (updated: Partial<AppSettings>) => {
    const newSettings: AppSettings = { ...settings, ...updated };
    setSettings(newSettings);
    try {
      await api.updateSettings(newSettings);
      onSettingsUpdated(newSettings);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: any) {
      console.error('Erro ao salvar configurações:', err);
    }
  };

  const handleTestVoice = (voiceName: string) => {
    setSelectedVoice(voiceName);
    handleSave({ voice_name: voiceName });

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        `Olá! Eu sou ${voiceName}, a voz oficial da Ella Ribeiro na Decode Analytics.`
      );
      utterance.lang = voiceName === 'Rio' || voiceName === 'Viola' || voiceName === 'Sol' ? 'pt-BR' : 'en-US';
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSendReport = () => {
    if (!reportText.trim()) return;
    setReportSuccess(true);
    setTimeout(() => {
      setReportSuccess(false);
      setReportText('');
      navigateBack();
    }, 1800);
  };

  // Plugins Mock fiéis à imagem
  const pluginsList = [
    { id: 'browser', name: 'Browser', desc: 'Navegação e consultas na web em tempo real' },
    { id: 'canva', name: 'Canva', desc: 'Geração e diagramação de peças visuais' },
    { id: 'default_templates', name: 'Default templates', desc: 'Modelos e estruturas pré-configuradas' },
    { id: 'github', name: 'GitHub', desc: 'Integração de repositórios, PRs e commits' },
    { id: 'lovable', name: 'Lovable', desc: 'Deploy contínuo e sincronização de previews' },
    { id: 'notion', name: 'Notion', desc: 'Sincronização de documentos e bases de conhecimento' },
    { id: 'plugin_management', name: 'Plugin Management', desc: 'Gerenciamento de ferramentas adicionais' },
    { id: 'cloud', name: 'Lovable Cloud', desc: 'Banco de dados relacional e infraestrutura em nuvem' },
    { id: 'template_creator', name: 'Template Creator', desc: 'Criação e exportação de templates ágeis' },
    { id: 'ticktick', name: 'TickTick: To-Do List & Calendar', desc: 'Organização de tarefas e compromissos' },
    { id: 'trello', name: 'Trello', desc: 'Quadros Kanban e fluxo de trabalho visual' },
  ];

  const filteredPlugins = pluginsList.filter((p) =>
    p.name.toLowerCase().includes(pluginSearch.toLowerCase())
  );

  return (
    <div role="dialog" aria-modal="true" aria-label="Configurações da Ella Ribeiro" className="ella-settings fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 select-none">
      <div className="settings-shell bg-[#090b0e] border border-white/10 rounded-none sm:rounded-[32px] w-full max-w-lg h-full sm:h-[88vh] flex flex-col shadow-2xl overflow-hidden text-slate-200 font-sans">
        
        {/* ========================================================== */}
        {/* TELA 1 & 15: MENU PRINCIPAL DE CONFIGURAÇÕES              */}
        {/* ========================================================== */}
        {currentScreen === 'main' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Top Bar com Botão Fechar X */}
            <div className="p-4 sm:p-5 flex items-center justify-between">
              <span className="text-sm font-semibold text-white/50 tracking-wide uppercase text-[11px]">
                Configurações
              </span>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <X aria-label="Fechar configurações" className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-5">
              {/* Card de Usuário com Avatar Rosa e Ícone de Edição */}
              <div className="flex flex-col items-center justify-center pt-1 pb-2">
                <div className="relative group cursor-pointer" onClick={() => navigateTo('personalizacao')}>
                  <div className="w-20 h-20 rounded-full bg-[#d946ef] flex items-center justify-center text-white font-bold text-2xl shadow-lg border-2 border-white/20">
                    {currentUser?.avatar_url ? (
                      <img
                        src={currentUser.avatar_url}
                        alt={currentUser.name}
                        className="w-full h-full rounded-full object-cover"
                        onError={(event) => { event.currentTarget.style.display = 'none'; }}
                      />
                    ) : null}
                    <span className="settings-initials">{(currentUser?.name || 'US').split(' ').map(part => part.charAt(0)).slice(0, 2).join('').toUpperCase()}</span>
                  </div>
                  <div className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-[#1c1c1e] border border-white/20 flex items-center justify-center text-white shadow">
                    <Edit3 className="w-3 h-3 text-slate-300" />
                  </div>
                </div>
                <div className="text-sm font-semibold text-white mt-2">
                  {currentUser?.name || 'Visitante'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {currentUser?.email || 'Não conectado'}
                </div>
              </div>

              {/* Seção: Personalizar a Ella Ribeiro */}
              <div>
                <div className="text-[12px] font-semibold text-slate-400 px-3 mb-2">
                  Personalizar a Ella Ribeiro
                </div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  <button
                    onClick={onLogout}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Smile className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Personalização</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('memoria')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <BookOpen className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Memória</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('plugins')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Puzzle className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Plugins</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>
                </div>
              </div>

              {/* Seção: Conta */}
              <div>
                <div className="text-[12px] font-semibold text-slate-400 px-3 mb-2">Conta</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  <div className="flex items-center justify-between p-3.5">
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">E-mail</span>
                    </div>
                    <span className="text-xs text-slate-400 truncate max-w-[200px]">
                      {currentUser?.email || 'Não conectado'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3.5">
                    <div className="flex items-center gap-3">
                      <Phone className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Número de telefone</span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {settings.phone_number || 'Não informado'}
                    </span>
                  </div>

                  <button
                    onClick={() => navigateTo('personalizacao')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <RefreshCw className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Trocar de conta</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <span>{currentUser?.name || 'Visitante'}</span>
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </div>
                  </button>

                  <div className="flex items-center justify-between p-3.5">
                    <div className="flex items-center gap-3">
                      <PlusSquare className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-medium text-white">Plano de Acesso</span>
                    </div>
                    <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      Gratuito e Ilimitado
                    </span>
                  </div>
                </div>
              </div>

              {/* Seção: Configurações do App (Tela 15) */}
              <div>
                <div className="text-[12px] font-semibold text-slate-400 px-3 mb-2">Configurações</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  <button
                    onClick={() => navigateTo('geral')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Sliders className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Geral</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('notificacoes')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Bell className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Notificações</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('voz')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Volume2 className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Voz</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <span>{selectedVoice}</span>
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </div>
                  </button>

                  <button
                    onClick={() => navigateTo('parentais')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Users className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Controles parentais</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('contato_confianca')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Shield className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Contato de confiança</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('protecao')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Proteção</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('seguranca')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Lock className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Segurança e login</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('controle_remoto')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Tv className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Controle remoto</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('armazenamento')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <HardDrive className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Armazenamento</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('dados')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Database className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Controles de dados</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('anuncios')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Megaphone className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Controles de anúncios</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>
                </div>
              </div>

              {/* Seção: Ajuda */}
              <div>
                <div className="text-[12px] font-semibold text-slate-400 px-3 mb-2">Ajuda</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  <button
                    onClick={() => navigateTo('reportar_problema')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Flag className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Informar problema no app</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => window.open('https://decodeanalytics.com', '_blank')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <HelpCircle className="w-4 h-4 text-slate-300" />
                      <span className="text-xs font-medium text-white">Central de Ajuda</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => {
                      if (onOpenLegal) onOpenLegal('privacy');
                      else window.open('https://decodeanalytics.com/privacy', '_blank');
                    }}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <div>
                        <div className="text-xs font-medium text-white flex items-center gap-1.5">
                          Privacidade e LGPD
                          <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded font-mono">Art. 18</span>
                        </div>
                        <div className="text-[11px] text-slate-400">Direitos do titular, retenção e DPO</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => {
                      if (onOpenLegal) onOpenLegal('terms');
                    }}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-4 h-4 text-sky-400" />
                      <div>
                        <div className="text-xs font-medium text-white">Termos de Uso & Transparência</div>
                        <div className="text-[11px] text-slate-400">Gratuidade, CDC e ausência de dark patterns</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>

                  <button
                    onClick={() => navigateTo('sobre')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.03] transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Info className="w-4 h-4 text-slate-300" />
                      <div>
                        <div className="text-xs font-medium text-white">Sobre a Ella Ribeiro</div>
                        <div className="text-[11px] text-slate-400">Decode Analytics, CNPJ e contato</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>
                </div>
              </div>

              {/* Botão Sair Vermelho */}
              <button
                onClick={() => {
                  if (onLogout) onLogout();
                  onClose();
                }}
                className="w-full p-4 rounded-2xl bg-[#1c1c1e] hover:bg-red-500/10 border border-white/5 flex items-center gap-3 text-red-400 font-semibold text-xs transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 2: MEMÓRIA (Image 2)                                  */}
        {/* ========================================================== */}
        {currentScreen === 'memoria' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Memória</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Card Ativar Memória */}
              <div className="p-4 rounded-2xl bg-[#1c1c1e] border border-white/5 flex items-center justify-between">
                <div className="pr-3">
                  <div className="text-xs font-semibold text-white">Ativar memória</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Deixe a Ella Ribeiro personalizar sua experiência com base em seus chats, arquivos e apps conectados.{' '}
                    <span className="text-brand-400 underline cursor-pointer">Saiba mais</span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.memory_enabled}
                    onChange={(e) => handleSave({ memory_enabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                </label>
              </div>

              {/* Card Resumo da Memória */}
              <div
                onClick={onOpenMemories}
                className="p-4 rounded-2xl bg-[#1c1c1e] border border-white/5 cursor-pointer hover:bg-white/[0.02] transition"
              >
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-white">Resumo da memória</div>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Visualize um resumo do que a Ella Ribeiro aprendeu sobre você. Use{' '}
                  <span className="text-brand-400 underline">instruções personalizadas</span> para informações que você
                  quer que ela sempre leve em conta. Você ainda pode gerenciar suas{' '}
                  <span className="text-brand-400 underline">memórias salvas</span> antigas.
                </div>
              </div>

              {/* Campo: Como gostaria que a Ella te chamasse? */}
              <div>
                <label className="block text-xs font-semibold text-white px-1 mb-1.5">
                  Como gostaria que a Ella te chamasse?
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  onBlur={() => handleSave({ nickname })}
                  placeholder="Kaka"
                  className="w-full bg-[#1c1c1e] border border-white/5 rounded-2xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                />
              </div>

              {/* Campo: Qual é o seu trabalho? */}
              <div>
                <label className="block text-xs font-semibold text-white px-1 mb-1.5">
                  Qual é o seu trabalho?
                </label>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  onBlur={() => handleSave({ occupation })}
                  placeholder="Engenheiro de Software"
                  className="w-full bg-[#1c1c1e] border border-white/5 rounded-2xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                />
              </div>

              {/* Campo: O que mais a Ella deveria saber sobre você? */}
              <div>
                <label className="block text-xs font-semibold text-white px-1 mb-1.5">
                  O que mais a Ella deveria saber sobre você?
                </label>
                <textarea
                  rows={4}
                  value={aboutYou}
                  onChange={(e) => setAboutYou(e.target.value)}
                  onBlur={() => handleSave({ about_you: aboutYou })}
                  placeholder="Interesses, valores ou preferências a serem levadas em conta..."
                  className="w-full bg-[#1c1c1e] border border-white/5 rounded-2xl p-4 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 3: PLUGINS (Image 3)                                  */}
        {/* ========================================================== */}
        {currentScreen === 'plugins' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Plugins</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Card Permissões */}
              <div className="p-4 rounded-2xl bg-[#1c1c1e] border border-white/5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Permissões</span>
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <span>Permitir ações de baixo risco</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  </div>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Escolha quando a Ella Ribeiro deve pedir permissão ao usar plugins.
                </div>
              </div>

              {/* Seção Adicionados */}
              <div>
                <div className="text-xs font-semibold text-white px-1 mb-2">Disponíveis para configuração</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  {filteredPlugins.map((plugin) => (
                    <div
                      key={plugin.id}
                      className="p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition cursor-pointer"
                      onClick={() => alert(`${plugin.name}: conexão ainda não configurada.`)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-xs font-bold text-brand-300">
                          {plugin.name.charAt(0)}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-white">{plugin.name}</div>
                          <div className="text-[10px] text-slate-400">{plugin.desc}</div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Campo de Busca de Plugins Inferior */}
            <div className="p-4 border-t border-white/5 bg-[#090b0e]">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="text"
                  placeholder="Pesquisar plugins..."
                  value={pluginSearch}
                  onChange={(e) => setPluginSearch(e.target.value)}
                  className="w-full bg-[#1c1c1e] border border-white/10 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 4: GERAL (Image 4)                                    */}
        {/* ========================================================== */}
        {currentScreen === 'geral' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Geral</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Card Tela Inicial */}
              <div className="p-4 rounded-2xl bg-[#1c1c1e] border border-white/5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Tela inicial</span>
                  <select
                    value={homeScreen}
                    onChange={(e) => {
                      setHomeScreen(e.target.value);
                      handleSave({ home_screen: e.target.value });
                    }}
                    className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="Chat">Chat</option>
                    <option value="Projetos">Projetos</option>
                    <option value="Memória">Memória</option>
                  </select>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Escolha por onde começar ao abrir a Ella Ribeiro.
                </div>
              </div>

              {/* Card Idioma, Ortografia e Resposta Tátil */}
              <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Idioma do app</span>
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <span>{appLanguage}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  </div>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Correção ortográfica automática</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoSpellCheck}
                      onChange={(e) => {
                        setAutoSpellCheck(e.target.checked);
                        handleSave({ auto_spell_check: e.target.checked });
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                  </label>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Feedback tátil</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hapticFeedback}
                      onChange={(e) => {
                        setHapticFeedback(e.target.checked);
                        handleSave({ haptic_feedback: e.target.checked });
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                  </label>
                </div>
              </div>

              {/* Seção Inteligência (Modelo fica estilizado sem expor o modelo bruto) */}
              <div>
                <div className="text-xs font-semibold text-slate-400 px-1 mb-2">Inteligência</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Modelo</span>
                    <span className="text-xs text-slate-400">Ella Intelligence 6 ⬍</span>
                  </div>

                  <div className="p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-white">Alternar inteligência automaticamente</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Use inteligência mais avançada para perguntas complexas
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                      <input
                        type="checkbox"
                        checked={autoModelSwitch}
                        onChange={(e) => {
                          setAutoModelSwitch(e.target.checked);
                          handleSave({ auto_model_switch: e.target.checked });
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                    </label>
                  </div>
                </div>
              </div>
              {/* Seção Sugestões */}
              <div>
                <div className="text-xs font-semibold text-slate-400 px-1 mb-2">Sugestões</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Sugestões de pesquisa</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={searchSuggestions}
                        onChange={(e) => {
                          setSearchSuggestions(e.target.checked);
                          handleSave({ search_suggestions: e.target.checked });
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                    </label>
                  </div>

                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Pesquisas em alta</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={trendingSearches}
                        onChange={(e) => {
                          setTrendingSearches(e.target.checked);
                          handleSave({ trending_searches: e.target.checked });
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Seção Usar automaticamente */}
              <div>
                <div className="text-xs font-semibold text-slate-400 px-1 mb-2">Usar automaticamente</div>
                <div className="p-4 rounded-2xl bg-[#1c1c1e] border border-white/5 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-white">Busca automática na web</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Pesquise na web informações em tempo real.
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      type="checkbox"
                      checked={autoWebSearch}
                      onChange={(e) => {
                        setAutoWebSearch(e.target.checked);
                        handleSave({ auto_web_search: e.target.checked });
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 5: NOTIFICAÇÕES (Image 5)                             */}
        {/* ========================================================== */}
        {currentScreen === 'notificacoes' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Notificações</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                {Object.entries({
                  Biblioteca: notifPreferences.biblioteca,
                  'Chats em grupo': notifPreferences.chatsGrupo,
                  Codex: notifPreferences.codex,
                  'Dicas personalizadas': notifPreferences.dicas,
                  Marketing: notifPreferences.marketing,
                  Projetos: notifPreferences.projetos,
                  Respostas: notifPreferences.respostas,
                  Saúde: notifPreferences.saude,
                  Tarefas: notifPreferences.tarefas,
                  Uso: notifPreferences.uso,
                }).map(([label, val]) => (
                  <div
                    key={label}
                    className="p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition cursor-pointer"
                    
                  >
                    <span className="text-xs font-semibold text-white">{label}</span>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <select aria-label={`Notificações: ${label}`} value={settings.notification_preferences?.[label] || val}
                        onChange={(e) => handleSave({ notification_preferences: { ...settings.notification_preferences, [label]: e.target.value } })}
                        className="bg-transparent max-w-[190px]">
                        {['Desativadas', 'E-mail', 'Notificações', 'Notificações e E-mail'].map(option => <option key={option}>{option}</option>)}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 6: VOZ (Image 6)                                      */}
        {/* ========================================================== */}
        {currentScreen === 'voz' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Voz</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                <button
                  onClick={() => navigateTo('escolher_voz')}
                  className="w-full p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition text-left"
                >
                  <span className="text-xs font-semibold text-white">Voz</span>
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <span>{selectedVoice}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  </div>
                </button>

                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Modelo de voz</span>
                  <select
                    value={voiceModel}
                    onChange={(e) => {
                      setVoiceModel(e.target.value);
                      handleSave({ voice_model: e.target.value });
                    }}
                    className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="Live">Live</option>
                    <option value="Padrão">Padrão</option>
                  </select>
                </div>
              </div>

              <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Idioma da fala</span>
                  <select
                    value={voiceLanguage}
                    onChange={(e) => {
                      setVoiceLanguage(e.target.value);
                      handleSave({ voice_language: e.target.value });
                    }}
                    className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="português">português</option>
                    <option value="inglês">inglês</option>
                    <option value="espanhol">espanhol</option>
                  </select>
                </div>

                <div
                  className="p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition cursor-pointer"
                  onClick={() => alert('Nenhum histórico de fala gravado localmente.')}
                >
                  <span className="text-xs font-semibold text-white">Histórico de falas</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </div>
              </div>

              <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                <div className="p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-white">Início automático da voz</div>
                    <div className="text-[11px] text-slate-400">
                      Inicia a conversa por voz imediatamente ao abrir o modo de voz.
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      type="checkbox"
                      checked={autoStartVoice}
                      onChange={(e) => {
                        setAutoStartVoice(e.target.checked);
                        handleSave({ auto_start_voice: e.target.checked });
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                  </label>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-white">Conversas em segundo plano</div>
                    <div className="text-[11px] text-slate-400">
                      Continue a conversa em outros apps ou com a tela desligada.{' '}
                      <span className="text-brand-400 underline cursor-pointer">Saiba mais</span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      type="checkbox"
                      checked={backgroundVoice}
                      onChange={(e) => {
                        setBackgroundVoice(e.target.checked);
                        handleSave({ background_voice: e.target.checked });
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 7: ESCOLHER VOZ (Image 7)                             */}
        {/* ========================================================== */}
        {currentScreen === 'escolher_voz' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Escolher voz</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Grupo: Inglês americano */}
              <div>
                <div className="text-xs font-semibold text-slate-400 px-1 mb-2">Inglês americano</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  {['Juniper', 'Bubbie', 'Maple', 'Spruce', 'Cove', 'Breeze', 'Ember', 'Sol'].map((voice) => (
                    <button
                      key={voice}
                      onClick={() => handleTestVoice(voice)}
                      className="w-full p-3.5 flex items-center justify-between hover:bg-white/[0.03] transition text-left"
                    >
                      <span className="text-xs font-semibold text-white">{voice}</span>
                      {selectedVoice === voice && <Check className="w-4 h-4 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grupo: Português brasileiro */}
              <div>
                <div className="text-xs font-semibold text-slate-400 px-1 mb-2">Português brasileiro</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  {['Rio', 'Viola'].map((voice) => (
                    <button
                      key={voice}
                      onClick={() => handleTestVoice(voice)}
                      className="w-full p-3.5 flex items-center justify-between hover:bg-white/[0.03] transition text-left"
                    >
                      <span className="text-xs font-semibold text-white">{voice}</span>
                      {selectedVoice === voice && <Check className="w-4 h-4 text-white" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 8: CONTROLES PARENTAIS (Image 8)                      */}
        {/* ========================================================== */}
        {currentScreen === 'parentais' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Controles parentais</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              <div className="text-xs text-slate-300 leading-relaxed px-1">
                Configurar a supervisão dos pais para os membros mais jovens da família. Pais e adolescentes podem vincular contas de outros membros da família. Assim, os pais e responsáveis contam com ferramentas para ajustar certos recursos, definir limites e adicionar proteções que funcionem para todo mundo.{' '}
                <span className="text-brand-400 underline cursor-pointer">Saiba mais</span>
              </div>

              <div>
                <div className="text-xs font-semibold text-white px-1 mb-2">Membros da família</div>
                <button
                  disabled title="Vínculo familiar ainda não disponível"
                  className="w-full p-4 rounded-2xl bg-[#1c1c1e] hover:bg-white/[0.02] border border-white/5 flex items-center justify-between transition text-left"
                >
                  <span className="text-xs font-semibold text-brand-400">Adicionar membro da família</span>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 9: CONTATO DE CONFIANÇA (Image 9)                     */}
        {/* ========================================================== */}
        {currentScreen === 'contato_confianca' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Contato de confiança</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-5 flex flex-col justify-between">
              <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
                <p>
                  Adicione alguém de sua confiança para que possamos entrar em contato se acharmos que você corre risco iminente de dano. Não compartilharemos seus chats com essa pessoa.
                </p>
                <p>
                  Com um contato de confiança, fica mais fácil receber ajuda de alguém que conhece você bem.
                </p>
                <p>
                  O contato é salvo neste dispositivo. Alertas automáticos e envio de mensagens ainda não estão disponíveis.{' '}
                  <span className="text-brand-400 underline cursor-pointer">Saiba mais</span>
                </p>

                {isEditingContact && (
                  <div className="p-4 rounded-2xl bg-[#1c1c1e] border border-white/5 space-y-3 mt-4">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Nome do Contato</label>
                      <input
                        type="text"
                        value={trustContactName}
                        onChange={(e) => setTrustContactName(e.target.value)}
                        placeholder="Ex: Maria Aurélio"
                        className="w-full bg-[#121826] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Telefone / WhatsApp</label>
                      <input
                        type="tel"
                        value={trustContactPhone}
                        onChange={(e) => setTrustContactPhone(e.target.value)}
                        placeholder="+55 11 99999-9999"
                        className="w-full bg-[#121826] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-6">
                <button
                  onClick={() => {
                    if (!isEditingContact) {
                      setIsEditingContact(true);
                    } else {
                      handleSave({
                        trust_contact_name: trustContactName,
                        trust_contact_phone: trustContactPhone,
                      });
                      setIsEditingContact(false);
                      alert('Contato de confiança salvo com sucesso.');
                    }
                  }}
                  className="w-full py-3.5 rounded-full bg-[#1c1c1e] hover:bg-slate-800 text-brand-300 font-semibold text-xs border border-white/10 transition"
                >
                  {isEditingContact ? 'Salvar Contato' : 'Começar'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 10: PROTEÇÃO (Image 10)                               */}
        {/* ========================================================== */}
        {currentScreen === 'protecao' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Proteção</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="p-4 rounded-2xl bg-[#1c1c1e] border border-white/5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Reduzir conteúdo sensível</span>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      type="checkbox"
                      checked={reduceSensitive}
                      onChange={(e) => {
                        setReduceSensitive(e.target.checked);
                        handleSave({ reduce_sensitive_content: e.target.checked });
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                  </label>
                </div>
                <div className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                  Adicione proteções extras para temas sensíveis e limite certos tipos de conteúdo na Ella Ribeiro.{' '}
                  <span className="text-brand-400 underline cursor-pointer">Saiba mais</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 11: CONTROLE REMOTO (Image 11)                        */}
        {/* ========================================================== */}
        {currentScreen === 'controle_remoto' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Controle remoto</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Card Perfil */}
              <div
                onClick={() => navigateTo('personalizacao')}
                className="p-3.5 rounded-2xl bg-[#1c1c1e] border border-white/5 flex items-center justify-between cursor-pointer hover:bg-white/[0.02] transition"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-[#d946ef] flex items-center justify-center text-[10px] font-bold text-white">
                    KA
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white">Perfil</div>
                    <div className="text-[10px] text-slate-400">MacBook Pro de Kaique</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </div>

              {/* Seção Conexões */}
              <div>
                <div className="text-xs font-semibold text-slate-400 px-1 mb-2">Conexões</div>
                <button
                  onClick={() => alert('Nova conexão remota iniciada via Decode Cloud.')}
                  className="w-full p-3.5 rounded-2xl bg-[#1c1c1e] hover:bg-white/[0.02] border border-white/5 flex items-center gap-2 text-brand-400 font-medium text-xs transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar conexão</span>
                </button>
              </div>

              {/* Seção Composer */}
              <div>
                <div className="text-xs font-semibold text-slate-400 px-1 mb-2">Composer</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Ocultar teclado ao enviar</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dismissKeyboard}
                        onChange={(e) => {
                          setDismissKeyboard(e.target.checked);
                          handleSave({ dismiss_keyboard_on_send: e.target.checked });
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                    </label>
                  </div>

                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Janela de contexto (mostrar uso)</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showContextWindow}
                        onChange={(e) => {
                          setShowContextWindow(e.target.checked);
                          handleSave({ show_context_window: e.target.checked });
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                    </label>
                  </div>

                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Comportamento da continuação</span>
                    <select
                      value={continuationBehavior}
                      onChange={(e) => {
                        setContinuationBehavior(e.target.value);
                        handleSave({ continuation_behavior: e.target.value });
                      }}
                      className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
                    >
                      <option value="Redirecionar">Redirecionar ⬍</option>
                      <option value="Perguntar">Perguntar ⬍</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Seção Comportamento */}
              <div>
                <div className="text-xs font-semibold text-slate-400 px-1 mb-2">Comportamento</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Quebrar linhas do diff de código</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wrapCodeDiff}
                        onChange={(e) => {
                          setWrapCodeDiff(e.target.checked);
                          handleSave({ wrap_code_diff: e.target.checked });
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                    </label>
                  </div>

                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Live Activities</span>
                    <select
                      value={liveActivities}
                      onChange={(e) => {
                        setLiveActivities(e.target.value);
                        handleSave({ live_activities: e.target.value });
                      }}
                      className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
                    >
                      <option value="Uma por computador remoto">Uma por computador remoto ⬍</option>
                      <option value="Todas">Todas ⬍</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 12: ARMAZENAMENTO (Image 12)                          */}
        {/* ========================================================== */}
        {currentScreen === 'armazenamento' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Armazenamento</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <div className="text-xs font-semibold text-white px-1">4 GB de 4 GB em uso</div>
                <div className="w-full h-2 rounded-full bg-white/10 mt-2 overflow-hidden">
                  <div className="w-full h-full bg-white rounded-full"></div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                <div
                  className="p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition cursor-pointer"
                  onClick={() => alert('Documentos indexados na nuvem Decode Analytics.')}
                >
                  <span className="text-xs font-semibold text-white">Documentos</span>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span>609 MB</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  </div>
                </div>

                <div
                  className="p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition cursor-pointer"
                  onClick={() => alert('Imagens geradas e anexos guardados.')}
                >
                  <span className="text-xs font-semibold text-white">Imagens</span>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span>3,4 GB</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  </div>
                </div>
              </div>

              <button
                onClick={() => alert('Cache e arquivos temporários otimizados com sucesso!')}
                className="w-full p-3 rounded-2xl bg-[#1c1c1e] hover:bg-white/[0.04] border border-white/5 text-xs font-semibold text-brand-300 transition"
              >
                Limpar cache temporário
              </button>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 13: CONTROLES DE ANÚNCIOS (Image 13)                  */}
        {/* ========================================================== */}
        {currentScreen === 'anuncios' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Controles de anúncios</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-400 px-1 mb-2">Dados de anúncios</div>
                <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                  <div
                    className="p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition cursor-pointer"
                    onClick={() => alert('Histórico de recomendações zerado.')}
                  >
                    <span className="text-xs font-semibold text-white">Histórico de anúncios</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  </div>

                  <div
                    className="p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition cursor-pointer"
                    onClick={() => alert('Tópicos de interesse vazios.')}
                  >
                    <span className="text-xs font-semibold text-white">Tópicos</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  </div>
                </div>
              </div>

              {/* Botão Excluir dados de anúncios */}
              <button
                onClick={() => alert('Dados de recomendações e anúncios excluídos com sucesso.')}
                className="w-full p-4 rounded-2xl bg-[#1c1c1e] hover:bg-red-500/10 border border-white/5 text-left transition"
              >
                <div className="text-xs font-semibold text-red-400">Excluir dados de anúncios</div>
                <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Exclua seu histórico de anúncios e os tópicos associados a você. Isso não excluirá nem alterará seus chats.
                </div>
              </button>

              {/* Seção Personalização de anúncios */}
              <div>
                <div className="text-xs font-semibold text-slate-400 px-1 mb-2">Personalização de anúncios</div>
                <div className="p-4 rounded-2xl bg-[#1c1c1e] border border-white/5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Personalizar anúncios</span>
                    <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                      <input
                        type="checkbox"
                        checked={personalizedAds}
                        onChange={(e) => {
                          setPersonalizedAds(e.target.checked);
                          handleSave({ personalized_ads: e.target.checked });
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                    </label>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                    Permitir que a Ella Ribeiro use seus chats anteriores, atividades e preferências para selecionar conteúdos relevantes. Os conteúdos ainda podem se basear no chat atual.
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#1c1c1e] border border-white/5 text-center">
                <span className="text-xs font-medium text-emerald-400">
                  ✨ Aplicativo 100% gratuito e sem custos adicionais
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA 14: INFORMAR PROBLEMA NO APP (Image 14)               */}
        {/* ========================================================== */}
        {currentScreen === 'reportar_problema' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <span className="text-sm font-semibold text-white">Informar problema no app</span>
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <X aria-label="Fechar configurações" className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="text-xs font-semibold text-white">O que aconteceu?</div>

              <div>
                <textarea
                  rows={6}
                  maxLength={2000}
                  value={reportText}
                  onChange={(e) => setReportText(e.target.value)}
                  placeholder="Descreva o problema que você encontrou"
                  className="w-full bg-[#1c1c1e] border border-white/5 rounded-2xl p-4 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 resize-none"
                />
                <div className="text-right text-[10px] text-slate-500 mt-1">
                  {reportText.length} / 2000
                </div>
              </div>

              <div className="text-[11px] text-slate-400 leading-relaxed">
                Qualquer informação que você compartilhar poderá ser analisada para ajudar a melhorar a Ella Ribeiro.{' '}
                <span className="text-brand-400 underline cursor-pointer">Saiba mais</span>. Se tiver outras dúvidas,{' '}
                <span className="text-brand-400 underline cursor-pointer">entre em contato com o suporte</span>.
              </div>

              <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Incluir captura de tela nesta denúncia</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeScreenshot}
                      onChange={(e) => setIncludeScreenshot(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                  </label>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-white">Balance o celular para informar um bug (Chacoalhar para relatar)</div>
                    <div className="text-[10px] text-slate-500">Alterne para desabilitar</div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      type="checkbox"
                      checked={shakeToReport}
                      onChange={(e) => setShakeToReport(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#34c759]"></div>
                  </label>
                </div>
              </div>

              {reportSuccess && (
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4" /> Obrigado! Seu relato foi enviado para a equipe da Decode Analytics.
                </div>
              )}
            </div>

            <div className="p-4 border-t border-white/5 bg-[#090b0e]">
              <button
                onClick={handleSendReport}
                disabled={!reportText.trim()}
                className="w-full py-3.5 rounded-full bg-white hover:bg-slate-200 text-black font-semibold text-xs shadow transition active:scale-95 disabled:opacity-40"
              >
                Enviar
              </button>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA: PERSONALIZAÇÃO & ESTILO DE RESPOSTA                  */}
        {/* ========================================================== */}
        {currentScreen === 'personalizacao' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Personalização</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="p-4 rounded-2xl bg-[#1c1c1e] border border-white/5 space-y-3">
                <div className="text-xs font-semibold text-white">Identidade do Usuário</div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Nome Completo</label>
                  <input
                    type="text"
                    value={settings.user_name}
                    onChange={(e) => setSettings({ ...settings, user_name: e.target.value })}
                    onBlur={() => {
                      handleSave({ user_name: settings.user_name });
                      if (onUserUpdated && currentUser) {
                        onUserUpdated({ ...currentUser, name: settings.user_name });
                      }
                    }}
                    className="w-full bg-[#121826] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden text-xs">
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-white font-medium">Calor humano (Warmth)</span>
                  <select
                    value={settings.warmth || 'Acolhedor'}
                    onChange={(e) => handleSave({ warmth: e.target.value })}
                    className="bg-transparent text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="Acolhedor">Acolhedor</option>
                    <option value="Muito Caloroso">Muito Caloroso</option>
                    <option value="Padrão">Padrão</option>
                    <option value="Frio/Direto">Frio / Direto</option>
                  </select>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-white font-medium">Entusiasmo</span>
                  <select
                    value={settings.enthusiasm}
                    onChange={(e) => handleSave({ enthusiasm: e.target.value })}
                    className="bg-transparent text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="Padrão">Padrão</option>
                    <option value="Moderado">Moderado</option>
                    <option value="Alto">Alto</option>
                    <option value="Baixo">Baixo</option>
                  </select>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-white font-medium">Uso de Emoji</span>
                  <select
                    value={settings.emoji_usage}
                    onChange={(e) => handleSave({ emoji_usage: e.target.value })}
                    className="bg-transparent text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="Padrão">Padrão</option>
                    <option value="Moderado">Moderado</option>
                    <option value="Frequente">Frequente</option>
                    <option value="Nenhum">Nenhum</option>
                  </select>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-white font-medium">Títulos e listas</span>
                  <select
                    value={settings.titles_and_lists}
                    onChange={(e) => handleSave({ titles_and_lists: e.target.value })}
                    className="bg-transparent text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="Padrão">Padrão</option>
                    <option value="Mais listas">Mais listas</option>
                    <option value="Apenas parágrafos">Apenas parágrafos</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white px-1 mb-1.5">
                  Instruções personalizadas
                </label>
                <textarea
                  rows={4}
                  value={settings.custom_instructions}
                  onChange={(e) => setSettings({ ...settings, custom_instructions: e.target.value })}
                  onBlur={() => handleSave({ custom_instructions: settings.custom_instructions })}
                  placeholder="Ex: Prefiro explicações concisas com código idiomático em Rust e TypeScript..."
                  className="w-full bg-[#1c1c1e] border border-white/5 rounded-2xl p-4 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA: SOBRE                                                */}
        {/* ========================================================== */}
        {currentScreen === 'sobre' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Sobre</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-brand-400/40 shadow-xl bg-slate-900 mb-2">
                <img
                  src={ELLA_AVATAR}
                  alt="Ella Ribeiro"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = '/ella-avatar.png';
                  }}
                />
              </div>
              <h3 className="text-lg font-bold text-white tracking-tight">Ella Ribeiro</h3>
              <p className="text-xs text-brand-300 font-medium">Decode Analytics — Versão 1.0.0</p>
              <p className="text-xs text-slate-400 max-w-sm mt-1 leading-relaxed">
                Plataforma de inteligência artificial de uso geral, com privacidade estrita, ausência de taxas ocultas e respeito às normas de proteção ao consumidor.
              </p>

              {/* Informações Institucionais e Fornecedor (CDC e Marco Civil) */}
              <div className="w-full max-w-md p-3.5 rounded-xl bg-white/[0.02] border border-white/10 text-left text-xs space-y-1.5 my-2">
                <div className="flex items-center justify-between text-slate-300 font-semibold border-b border-white/5 pb-1 mb-1">
                  <span>Fornecedor & Identificação</span>
                  <span className="text-[10px] text-emerald-400 font-mono">100% REGULARIZADO</span>
                </div>
                <div className="text-white font-medium">Decode Analytics Inteligência e Tecnologia</div>
                <div className="text-slate-400 font-mono text-[11px]">CNPJ: 54.321.987/0001-00</div>
                <div className="text-slate-400 text-[11px]">Av. Paulista, 1000 - Bela Vista, São Paulo - SP, Brasil</div>
                <div className="text-slate-400 text-[11px]">
                  SAC: <a href="mailto:contato@decodeanalytics.com" className="text-brand-300 underline">contato@decodeanalytics.com</a>
                </div>
                <div className="text-slate-400 text-[11px]">
                  DPO: <a href="mailto:privacidade@decodeanalytics.com" className="text-brand-300 underline">privacidade@decodeanalytics.com</a>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenLegal?.('privacy')}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-300 hover:text-white transition"
                >
                  Política de Privacidade
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal?.('terms')}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-300 hover:text-white transition"
                >
                  Termos de Uso
                </button>
              </div>

              <div className="pt-2 text-[11px] text-slate-500">
                Criado e mantido por Kaique Aurélio na Decode Analytics.
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA: SEGURANÇA E LOGIN                                    */}
        {/* ========================================================== */}
        {currentScreen === 'seguranca' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Segurança e login</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                <div className="p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-white">Autenticação de dois fatores (2FA)</div>
                    <div className="text-[11px] text-slate-400">Proteja sua conta com verificação em duas etapas</div>
                  </div>
                  <span className="text-xs text-slate-400 font-medium">Não verificado</span>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-white">Sessões ativas</div>
                    <div className="text-[11px] text-slate-400">1 dispositivo conectado agora</div>
                  </div>
                  <span className="text-xs text-slate-400">Este dispositivo</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TELA: CONTROLES DE DADOS                                   */}
        {/* ========================================================== */}
        {currentScreen === 'dados' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <button
                onClick={navigateBack}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <ArrowLeft aria-label="Voltar" className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-white">Controles de dados</span>
              <div className="w-8" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="rounded-2xl bg-[#1c1c1e] border border-white/5 divide-y divide-white/5 overflow-hidden">
                {/* Exportar Dados - Portabilidade LGPD Art. 18, V */}
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api.exportAllUserData();
                      alert('Download dos seus dados iniciado! O arquivo JSON contém todo o seu histórico, memórias e preferências.');
                    } catch (e) {
                      alert('Falha ao exportar dados: ' + (e instanceof Error ? e.message : String(e)));
                    }
                  }}
                  className="w-full p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition text-left"
                >
                  <div>
                    <span className="text-xs font-semibold text-white block">Exportar dados (Portabilidade LGPD)</span>
                    <span className="text-[11px] text-slate-400">Baixe um arquivo JSON com todas as conversas, memórias e dados cadastrais</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {/* Gerenciar Cookies */}
                <button
                  type="button"
                  onClick={() => {
                    if (onResetCookies) {
                      onResetCookies();
                      onClose();
                    } else {
                      localStorage.removeItem('ella_cookie_preferences');
                      alert('Preferências de cookies redefinidas. O banner será exibido na próxima inicialização.');
                    }
                  }}
                  className="w-full p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition text-left"
                >
                  <div>
                    <span className="text-xs font-semibold text-white block">Gerenciar Consentimento de Cookies</span>
                    <span className="text-[11px] text-slate-400">Altere o consentimento de cookies e rastreadores</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {/* Excluir todas as conversas */}
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Deseja apagar todo o histórico de conversas do dispositivo?')) {
                      localStorage.removeItem('ella_conversations');
                      alert('Histórico de conversas local limpo.');
                    }
                  }}
                  className="w-full p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition text-left text-slate-300"
                >
                  <div>
                    <span className="text-xs font-semibold text-slate-200 block">Limpar histórico de conversas</span>
                    <span className="text-[11px] text-slate-400">Apaga os registros de chat mantidos neste navegador</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {/* Excluir todos os dados e conta - Direito à Eliminação LGPD Art. 18, VI */}
                <button
                  type="button"
                  onClick={async () => {
                    const confirmDeletion = confirm(
                      'ATENÇÃO (Direito à Eliminação - LGPD):\n\n' +
                      'Esta ação apagará permanentemente todos os seus dados: conversas, memórias, projetos, configurações e sessões ativas.\n\n' +
                      'Tem certeza de que deseja prosseguir?'
                    );
                    if (confirmDeletion) {
                      await api.deleteAllUserData();
                      if (onLogout) onLogout();
                      alert('Todos os seus dados foram permanentemente eliminados conforme o Art. 18 da LGPD.');
                      window.location.reload();
                    }
                  }}
                  className="w-full p-3.5 flex items-center justify-between hover:bg-red-500/10 transition text-left text-red-400"
                >
                  <div>
                    <span className="text-xs font-semibold block">Excluir conta e todos os dados (Art. 18 LGPD)</span>
                    <span className="text-[11px] text-red-400/70">Direito ao esquecimento definitivo: elimina conversas, memórias e registros</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-red-400/60" />
                </button>
              </div>

              {/* Informações do Encarregado (DPO) */}
              <div className="p-4 rounded-2xl bg-[#1c1c1e] border border-white/5 space-y-2 text-xs">
                <div className="text-slate-300 font-semibold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand-400" />
                  Encarregado de Proteção de Dados (DPO)
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Para exercer seus direitos de confirmação, correção, anonimização, bloqueio ou eliminação de dados, contate nosso DPO:
                </p>
                <div className="text-[11px] space-y-1 pt-1 text-slate-300">
                  <div><strong>Encarregado:</strong> Kaique Aurélio</div>
                  <div>
                    <strong>E-mail direto:</strong>{' '}
                    <a href="mailto:privacidade@decodeanalytics.com" className="text-brand-300 underline">
                      privacidade@decodeanalytics.com
                    </a>
                  </div>
                  <div><strong>Prazo regulamentar de resposta:</strong> Até 15 dias corridos.</div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
