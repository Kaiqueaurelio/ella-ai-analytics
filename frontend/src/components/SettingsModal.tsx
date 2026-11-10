import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  ArrowLeft,
  User,
  Sliders,
  Shield,
  Eye,
  Bell,
  Lock,
  Archive,
  Users,
  Volume2,
  HardDrive,
  Sparkles,
  Smile,
  Keyboard,
  CreditCard,
  Database,
  Plug,
  Key,
  Code2,
  Check,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { AppSettings } from '../types';
import { api } from '../services/api';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: AppSettings;
  onSettingsUpdated: (newSettings: AppSettings) => void;
  onOpenMemories: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  onSettingsUpdated,
  onOpenMemories,
}) => {
  const [activeTab, setActiveTab] = useState<'personalizacao' | 'geral' | 'segurança' | 'revisao'>('personalizacao');
  const [settings, setSettings] = useState<AppSettings>(currentSettings);
  const [searchFilter, setSearchFilter] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setSettings(currentSettings);
  }, [currentSettings]);

  if (!isOpen) return null;

  const handleSave = async (updated: AppSettings) => {
    setSettings(updated);
    setIsSaving(true);
    try {
      await api.updateSettings(updated);
      onSettingsUpdated(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: any) {
      alert(`Erro ao salvar: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const menuSections = [
    {
      title: 'Pessoais',
      items: [
        { id: 'geral', label: 'Geral', icon: Sliders },
        { id: 'aparencia', label: 'Aparência', icon: Eye },
        { id: 'notificacoes', label: 'Notificações', icon: Bell },
        { id: 'perfil', label: 'Perfil', icon: User, external: true },
        { id: 'seguranca', label: 'Segurança e login', icon: Lock },
        { id: 'conta', label: 'Conta', icon: User },
        { id: 'arquivados', label: 'Chats arquivados', icon: Archive },
        { id: 'parentais', label: 'Controles parentais', icon: Users },
        { id: 'confianca', label: 'Contato de confiança', icon: Shield },
        { id: 'voz', label: 'Voz', icon: Volume2 },
        { id: 'armazenamento', label: 'Armazenamento', icon: HardDrive },
        { id: 'personalizacao', label: 'Personalização', icon: Sparkles, active: true },
        { id: 'mascotes', label: 'Mascotes', icon: Smile },
        { id: 'teclado', label: 'Teclado', icon: Keyboard },
        { id: 'faturamento', label: 'Faturamento', icon: CreditCard },
        { id: 'dados', label: 'Controles de dados', icon: Database },
      ],
    },
    {
      title: 'Integrações',
      items: [
        { id: 'plugins', label: 'Plugins', icon: Plug },
        { id: 'senhas', label: 'Senhas', icon: Key },
      ],
    },
    {
      title: 'Programação',
      items: [
        { id: 'revisao', label: 'Revisão de código', icon: Code2 },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="bg-[#0d111c] border border-slate-800 rounded-2xl w-full max-w-5xl h-[88vh] flex shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Barra Lateral das Configurações (Estilo Fiel ao ChatGPT) */}
        <aside className="w-64 sm:w-72 border-r border-slate-800/80 bg-[#090d16] flex flex-col select-none">
          {/* Voltar ao aplicativo */}
          <div className="p-3 border-b border-slate-800/60">
            <button
              onClick={onClose}
              className="flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition w-full p-1.5 rounded-lg hover:bg-slate-800/60"
            >
              <ArrowLeft className="w-4 h-4 text-slate-400" />
              <span>Voltar ao aplicativo</span>
            </button>
          </div>

          {/* Campo Pesquisar */}
          <div className="p-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Pesquisar"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full bg-[#121826] border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          {/* Navegação de Categorias */}
          <div className="flex-1 overflow-y-auto px-2 space-y-4 pb-4">
            {menuSections.map((section) => (
              <div key={section.title}>
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-3 mb-1">
                  {section.title}
                </div>
                <div className="space-y-0.5">
                  {section.items.map((item) => {
                    const isSelected = activeTab === item.id || (activeTab === 'personalizacao' && item.id === 'personalizacao');
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          if (item.id === 'personalizacao' || item.id === 'geral' || item.id === 'revisao') {
                            setActiveTab(item.id as any);
                          }
                        }}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                          isSelected
                            ? 'bg-[#1a2133] text-white'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-brand-400' : 'text-slate-500'}`} />
                          <span className="truncate">{item.label}</span>
                        </div>
                        {item.external && <ExternalLink className="w-3 h-3 text-slate-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Conteúdo Principal da Aba Personalização */}
        <main className="flex-1 flex flex-col bg-[#0d111c] overflow-y-auto">
          {/* Header Superior da Seção */}
          <div className="p-6 border-b border-slate-800/60 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Personalização</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure como a Ella Ribeiro gerencia a memória, o tom e a experiência de resposta.
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 max-w-3xl space-y-8">
            {/* Bloco 1: Memória da Ella Ribeiro */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">Memória da Ella Ribeiro</h3>
                  <p className="text-xs text-slate-400">
                    Configure como a Ella gerencia a memória.{' '}
                    <span className="text-brand-400 hover:underline cursor-pointer">Saiba mais</span>
                  </p>
                </div>
              </div>

              {/* Card Toggle e Botão Gerenciar Memória */}
              <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 divide-y divide-slate-800/80">
                {/* Ativar Memória */}
                <div className="flex items-center justify-between pb-3.5">
                  <div className="pr-4">
                    <div className="text-xs font-semibold text-white">Ativar memória</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      Permita que a Ella Ribeiro personalize sua experiência com base em seus chats, arquivos e projetos conectados.{' '}
                      <span className="text-brand-400 hover:underline cursor-pointer">Saiba mais</span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      type="checkbox"
                      checked={settings.memory_enabled}
                      onChange={(e) =>
                        handleSave({ ...settings, memory_enabled: e.target.checked })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                  </label>
                </div>

                {/* Resumo de Memória */}
                <div className="flex items-center justify-between pt-3.5">
                  <div className="pr-4">
                    <div className="text-xs font-semibold text-white">Resumo de memória</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      Visualize um resumo do que a Ella aprendeu sobre você. Você ainda pode gerenciar suas{' '}
                      <span className="text-brand-400 hover:underline cursor-pointer" onClick={onOpenMemories}>
                        memórias salvas antigas
                      </span>
                      .
                    </div>
                  </div>
                  <button
                    onClick={onOpenMemories}
                    className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white transition flex-shrink-0 border border-slate-700"
                  >
                    Gerenciar
                  </button>
                </div>
              </div>
            </div>

            {/* Bloco 2: Fotos de referência */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white">Fotos de referência</h3>
              <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 divide-y divide-slate-800/80">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <div className="text-xs font-semibold text-white">Foto de referência</div>
                    <div className="text-[11px] text-slate-400">
                      Esta é a foto que a Ella usa como referência quando você cria uma imagem sua
                    </div>
                  </div>
                  <button className="text-xs text-slate-300 hover:text-white flex items-center gap-1">
                    Adicionar <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-3">
                  <div>
                    <div className="text-xs font-semibold text-white">Foto de referência de corpo inteiro</div>
                    <div className="text-[11px] text-slate-400">
                      Usada para mostrar como roupas e acessórios ficam em você
                    </div>
                  </div>
                  <button className="text-xs text-slate-300 hover:text-white flex items-center gap-1">
                    Adicionar <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Bloco 3: Estilo e Tom (Warmth, Enthusiasm, Emoji, Titles & Lists, Tone) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Estilo, Calor e Tom de Resposta</h3>
                <span className="text-[10px] text-brand-300 font-mono bg-brand-500/10 border border-brand-500/20 px-2 py-0.5 rounded-full">
                  Inteligência Decode Analytics
                </span>
              </div>

              <div className="bg-[#121826] border border-slate-800 rounded-2xl p-2 divide-y divide-slate-800/80 text-xs">
                {/* Calor humano / Acolhimento (Warmth) */}
                <div className="flex items-center justify-between p-3">
                  <div>
                    <span className="text-slate-300 font-medium block">Calor humano (Warmth)</span>
                    <span className="text-[11px] text-slate-500">Nível de acolhimento e empatia nas respostas</span>
                  </div>
                  <select
                    value={settings.warmth || 'Acolhedor'}
                    onChange={(e) => handleSave({ ...settings, warmth: e.target.value })}
                    className="bg-[#1a2133] border border-slate-700 text-white rounded-xl px-3 py-1.5 focus:outline-none focus:border-brand-500 cursor-pointer"
                  >
                    <option value="Acolhedor">Acolhedor (Recomendado)</option>
                    <option value="Muito Caloroso">Muito Caloroso</option>
                    <option value="Padrão">Padrão</option>
                    <option value="Frio/Direto">Frio / Direto</option>
                  </select>
                </div>

                {/* Entusiasmo (Enthusiasm) */}
                <div className="flex items-center justify-between p-3">
                  <div>
                    <span className="text-slate-300 font-medium block">Entusiasmo</span>
                    <span className="text-[11px] text-slate-500">Energia e expressividade durante a conversa</span>
                  </div>
                  <select
                    value={settings.enthusiasm}
                    onChange={(e) => handleSave({ ...settings, enthusiasm: e.target.value })}
                    className="bg-[#1a2133] border border-slate-700 text-white rounded-xl px-3 py-1.5 focus:outline-none focus:border-brand-500 cursor-pointer"
                  >
                    <option value="Padrão">Padrão</option>
                    <option value="Moderado">Moderado</option>
                    <option value="Alto">Alto</option>
                    <option value="Baixo">Baixo</option>
                  </select>
                </div>

                {/* Emoji (Emoji Usage) */}
                <div className="flex items-center justify-between p-3">
                  <div>
                    <span className="text-slate-300 font-medium block">Uso de Emoji</span>
                    <span className="text-[11px] text-slate-500">Frequência de emoticons e ícones</span>
                  </div>
                  <select
                    value={settings.emoji_usage}
                    onChange={(e) => handleSave({ ...settings, emoji_usage: e.target.value })}
                    className="bg-[#1a2133] border border-slate-700 text-white rounded-xl px-3 py-1.5 focus:outline-none focus:border-brand-500 cursor-pointer"
                  >
                    <option value="Padrão">Padrão</option>
                    <option value="Moderado">Moderado</option>
                    <option value="Frequente">Frequente</option>
                    <option value="Nenhum">Nenhum (Texto Puro)</option>
                  </select>
                </div>

                {/* Títulos e listas (Titles and Lists) */}
                <div className="flex items-center justify-between p-3">
                  <div>
                    <span className="text-slate-300 font-medium block">Títulos e listas</span>
                    <span className="text-[11px] text-slate-500">Estruturação visual com tópicos e títulos markdown</span>
                  </div>
                  <select
                    value={settings.titles_and_lists}
                    onChange={(e) => handleSave({ ...settings, titles_and_lists: e.target.value })}
                    className="bg-[#1a2133] border border-slate-700 text-white rounded-xl px-3 py-1.5 focus:outline-none focus:border-brand-500 cursor-pointer"
                  >
                    <option value="Padrão">Padrão</option>
                    <option value="Mais listas">Mais listas e bullet points</option>
                    <option value="Apenas parágrafos">Apenas parágrafos contínuos</option>
                    <option value="Mínimo de formatação">Mínimo de formatação</option>
                  </select>
                </div>

                {/* Estilo e tom básicos */}
                <div className="flex items-center justify-between p-3">
                  <div>
                    <span className="text-slate-300 font-medium block">Estilo de comunicação</span>
                    <span className="text-[11px] text-slate-500">Personalidade central das respostas</span>
                  </div>
                  <select
                    value={settings.tone_style}
                    onChange={(e) => handleSave({ ...settings, tone_style: e.target.value })}
                    className="bg-[#1a2133] border border-slate-700 text-white rounded-xl px-3 py-1.5 focus:outline-none focus:border-brand-500 cursor-pointer"
                  >
                    <option value="Amigável">Amigável</option>
                    <option value="Profissional">Profissional</option>
                    <option value="Objetivo">Objetivo</option>
                    <option value="Descontraído">Descontraído</option>
                  </select>
                </div>

                {/* Cordialidade */}
                <div className="flex items-center justify-between p-3">
                  <div>
                    <span className="text-slate-300 font-medium block">Cordialidade</span>
                    <span className="text-[11px] text-slate-500">Formalidade no tratamento</span>
                  </div>
                  <select
                    value={settings.cordiality}
                    onChange={(e) => handleSave({ ...settings, cordiality: e.target.value })}
                    className="bg-[#1a2133] border border-slate-700 text-white rounded-xl px-3 py-1.5 focus:outline-none focus:border-brand-500 cursor-pointer"
                  >
                    <option value="Padrão">Padrão</option>
                    <option value="Formal">Formal</option>
                    <option value="Casual">Casual</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Bloco 4: Instruções Personalizadas */}
            <div className="space-y-3 pb-6">
              <h3 className="text-sm font-semibold text-white">Instruções personalizadas</h3>
              <p className="text-xs text-slate-400">
                O que você gostaria que a Ella Ribeiro soubesse sobre você para fornecer respostas melhores?
              </p>
              <textarea
                rows={4}
                value={settings.custom_instructions}
                onChange={(e) => setSettings({ ...settings, custom_instructions: e.target.value })}
                onBlur={() => handleSave(settings)}
                placeholder="Exemplo: Sou desenvolvedor de software na Decode Analytics. Prefiro exemplos de código em Rust e TypeScript, sempre priorizando explicações concisas e código idiomático."
                className="w-full bg-[#121826] border border-slate-800 rounded-2xl p-4 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 resize-none"
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
