import React, { useState } from 'react';
import {
  X,
  Shield,
  FileText,
  Building2,
  Scale,
  Eye,
  Mail,
  MapPin,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserCheck,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'privacy' | 'terms' | 'consumer' | 'licenses';
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'privacy',
}) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms' | 'consumer' | 'licenses'>(initialTab);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="relative w-full max-w-4xl max-h-[92dvh] bg-[#101319] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
        {/* Cabeçalho */}
        <header className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#151922]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-300">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 id="legal-modal-title" className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
                Central Jurídica & Privacidade
                <span className="text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  LGPD & CDC em Conformidade
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Ella Ribeiro — Desenvolvida pela Decode Analytics (Kaique Aurélio)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition"
            aria-label="Fechar termos e privacidade"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Barra de Abas */}
        <nav
          className="flex border-b border-white/10 bg-[#0d1016] px-4 overflow-x-auto text-xs font-medium no-scrollbar"
          aria-label="Abas jurídicas"
        >
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`flex items-center gap-2 py-3 px-3.5 border-b-2 transition whitespace-nowrap ${
              activeTab === 'privacy'
                ? 'border-brand-400 text-white font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4 text-brand-400" />
            Política de Privacidade (LGPD)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`flex items-center gap-2 py-3 px-3.5 border-b-2 transition whitespace-nowrap ${
              activeTab === 'terms'
                ? 'border-brand-400 text-white font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4 text-sky-400" />
            Termos de Uso
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('consumer')}
            className={`flex items-center gap-2 py-3 px-3.5 border-b-2 transition whitespace-nowrap ${
              activeTab === 'consumer'
                ? 'border-brand-400 text-white font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4 text-amber-400" />
            Transparência & Contato (CDC e Suporte)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('licenses')}
            className={`flex items-center gap-2 py-3 px-3.5 border-b-2 transition whitespace-nowrap ${
              activeTab === 'licenses'
                ? 'border-brand-400 text-white font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4 text-purple-400" />
            Licenças & Acessibilidade
          </button>
        </nav>

        {/* Conteúdo com rolagem */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 text-xs sm:text-sm leading-relaxed text-slate-300">
          {/* ======================================================== */}
          {/* ABA 1: POLÍTICA DE PRIVACIDADE (LGPD)                     */}
          {/* ======================================================== */}
          {activeTab === 'privacy' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <section className="p-4 rounded-xl bg-brand-950/40 border border-brand-800/40">
                <div className="flex items-center gap-2 text-brand-300 font-semibold mb-1">
                  <Shield className="w-4 h-4" />
                  Compromisso com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018)
                </div>
                <p className="text-xs text-slate-300">
                  Esta política descreve como a plataforma <strong>Ella Ribeiro</strong>, mantida pela <strong>Decode Analytics</strong>,
                  respeita sua privacidade, coleta apenas dados estritamente necessários, garante seus direitos e protege seus dados
                  pessoais sob as normas da Autoridade Nacional de Proteção de Dados (ANPD).
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Eye className="w-4 h-4 text-brand-400" />
                  1. Princípio da Minimização: Quais dados coletamos?
                </h3>
                <p>
                  Coletamos exclusivamente as informações estritamente necessárias para a prestação do serviço de inteligência artificial:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                  <li><strong>Dados de Autenticação (OAuth Google / Apple):</strong> Nome público e endereço de e-mail para identificação da sessão. Não temos acesso a suas senhas.</li>
                  <li><strong>Conteúdo Conversacional e Anexos:</strong> Mensagens enviadas no chat e arquivos anexados por você para gerar respostas contextualizadas.</li>
                  <li><strong>Preferências de Sistema:</strong> Escolhas de tom, estilo de resposta e ativação de memória pessoal.</li>
                  <li><strong>Registro de Consentimento:</strong> Timestamp do aceite dos Termos de Uso, versão da política aceita e preferências de cookies.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-400" />
                  2. Tabela de Retenção de Dados: Por quanto tempo guardamos cada informação?
                </h3>
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-white/[0.04] text-white border-b border-white/10">
                        <th className="p-2.5 font-semibold">Tipo de Dado</th>
                        <th className="p-2.5 font-semibold">Finalidade</th>
                        <th className="p-2.5 font-semibold">Período de Retenção</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      <tr>
                        <td className="p-2.5 font-medium text-slate-200">Sessão e Identificação (Nome e E-mail)</td>
                        <td className="p-2.5">Autenticação e controle de acesso</td>
                        <td className="p-2.5 text-slate-400">Enquanto a conta estiver ativa ou até exclusão solicitada pelo usuário.</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium text-slate-200">Histórico de Mensagens e Chats</td>
                        <td className="p-2.5">Continuidade conversacional</td>
                        <td className="p-2.5 text-slate-400">Armazenadas no navegador do usuário e no banco, apagadas imediatamente sob demanda.</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium text-slate-200">Memórias Pessoais e Projetos</td>
                        <td className="p-2.5">Contexto técnico personalizado</td>
                        <td className="p-2.5 text-slate-400">Até que o usuário edite ou apague na Central de Memórias e Projetos.</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium text-slate-200">Registros de Consentimento (LGPD)</td>
                        <td className="p-2.5">Comprovação jurídica de conformidade</td>
                        <td className="p-2.5 text-slate-400">5 anos (prazo prescricional do Art. 27 do CDC e obrigações do Marco Civil).</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium text-slate-200">Logs Técnicos e de Segurança</td>
                        <td className="p-2.5">Prevenção a fraudes e estabilidade</td>
                        <td className="p-2.5 text-slate-400">90 a 180 dias, após os quais são permanentemente descartados.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                  3. Direitos dos Titulares de Dados (Art. 18 da LGPD)
                </h3>
                <p>
                  Você é o único titular de seus dados e pode exercer a qualquer momento os seguintes direitos diretamente na plataforma:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
                    <strong className="text-white">Portabilidade & Acesso:</strong> Baixe todo o seu histórico e cadastros em formato JSON estruturado na aba <em>Controles de dados</em>.
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
                    <strong className="text-white">Eliminação Total (Esquecimento):</strong> Exclua todas as suas mensagens, memórias e conta com um clique definitivo.
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
                    <strong className="text-white">Revogação do Consentimento:</strong> Ajuste suas escolhas de cookies e comunicações de marketing a qualquer momento.
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
                    <strong className="text-white">Correção de Dados:</strong> Atualize seu nome e preferências nas configurações do aplicativo.
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  4. Protocolo de Resposta a Incidentes: Notificação à ANPD em até 3 dias úteis
                </h3>
                <p className="text-xs text-slate-300">
                  Em conformidade com o Artigo 48 da LGPD e a Resolução CD/ANPD nº 15/2024, caso ocorra qualquer incidente de segurança
                  que possa acarretar risco ou dano relevante aos direitos dos titulares, a Decode Analytics compromete-se a:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                  <li>Comunicar formalmente à Autoridade Nacional de Proteção de Dados (ANPD) em até <strong>3 (três) dias úteis</strong> a contar do conhecimento do incidente;</li>
                  <li>Notificar imediatamente todos os titulares afetados por meio do e-mail cadastrado e aviso em destaque na plataforma;</li>
                  <li>Informar com total transparência a natureza dos dados atingidos, as medidas de contenção adotadas e as recomendações para mitigação de riscos.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-sky-400" />
                  5. Proteção de Dados de Crianças e Adolescentes (Art. 14 da LGPD)
                </h3>
                <p className="text-xs text-slate-300">
                  O aplicativo da Ella Ribeiro é voltado para maiores de 18 anos. Não coletamos intencionalmente dados de crianças ou adolescentes.
                  O uso por menores de idade exige consentimento específico, expresso e destacado prestado por pelo menos um dos pais ou pelo
                  responsável legal. Caso seja identificado cadastro não autorizado de menor, a conta e os dados serão excluídos imediatamente.
                </p>
              </section>

              <section className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-brand-400" />
                  Canal do Encarregado de Proteção de Dados (DPO)
                </h4>
                <p className="text-xs text-slate-300">
                  Para exercer seus direitos de titular, tirar dúvidas sobre o tratamento de seus dados ou encaminhar solicitações:
                </p>
                <div className="text-xs space-y-1 text-slate-200">
                  <div><strong>Encarregado de Dados (DPO):</strong> Kaique Aurélio</div>
                  <div><strong>Organização:</strong> Decode Analytics Inteligência e Tecnologia</div>
                  <div>
                    <strong>E-mail direto do DPO:</strong>{' '}
                    <a href="mailto:decoanalytics@outlook.com.br" className="text-brand-300 underline hover:text-brand-200">
                      decoanalytics@outlook.com.br
                    </a>
                  </div>
                  <div><strong>Prazo regulamentar de resposta:</strong> Até 15 dias corridos (Art. 19, II da LGPD).</div>
                </div>
              </section>
            </div>
          )}

          {/* ======================================================== */}
          {/* ABA 2: TERMOS DE USO                                      */}
          {/* ======================================================== */}
          {activeTab === 'terms' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <section className="p-4 rounded-xl bg-sky-950/40 border border-sky-800/40">
                <div className="flex items-center gap-2 text-sky-300 font-semibold mb-1">
                  <FileText className="w-4 h-4" />
                  Termos de Uso da Assistente Ella Ribeiro
                </div>
                <p className="text-xs text-slate-300">
                  Ao utilizar a Ella Ribeiro, você concorda expressamente com os termos estabelecidos a seguir, que regem o acesso,
                  a utilização gratuita e os padrões éticos e legais da plataforma.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">1. Gratuidade Integral e Ausência de Taxas Ocultas</h3>
                <p className="text-xs text-slate-300">
                  O plano Grátis da Ella Ribeiro é <strong>gratuito e sem planos ocultos</strong>, com limite de
                  50 mensagens por dia por conta, renovado à meia-noite (horário de Brasília).
                  Não exigimos cadastro de cartão de crédito para utilização, não aplicamos assinaturas forçadas,
                  nem cobranças retroativas. O plano Pro, sem o limite diário, ainda não está à venda; quando for
                  oferecido pela Decode Analytics, será apresentado com preço e condições claras e adesão
                  estritamente opcional.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">2. Proibição Absoluta de Dark Patterns e Práticas Enganosas</h3>
                <p className="text-xs text-slate-300">
                  Em estrito cumprimento ao Código de Defesa do Consumidor (CDC) e aos princípios da boa-fé objetiva:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                  <li><strong>Sem Cronômetros Falsos de Escassez:</strong> Não utilizamos contadores regressivos fictícios ("Últimas horas!", "Vagas esgotando") para induzir o usuário a decisões precipitadas.</li>
                  <li><strong>Sem Avaliações Falsas:</strong> Não exibimos depoimentos, avaliações fictícias ou métricas fabricadas de satisfação.</li>
                  <li><strong>Sem Promessas Milagrosas:</strong> As respostas da inteligência artificial são orientativas e apoiam raciocínio e engenharia; não garantem enriquecimento, resultados infalíveis ou diagnósticos médicos/jurídicos privativos de profissionais habilitados.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">3. Propriedade Intelectual e Uso Ético</h3>
                <p className="text-xs text-slate-300">
                  O nome <strong>Ella Ribeiro</strong>, a identidade visual e o modelo conceitual são criações exclusivas de <strong>Kaique Aurélio</strong> e propriedade intelectual da <strong>Decode Analytics</strong>.
                  O usuário compromete-se a:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                  <li>Não utilizar o sistema para geração de conteúdos ilícitos, discursos de ódio, violação de privacidade de terceiros ou fraudes;</li>
                  <li>Não tentar fazer engenharia reversa para reprodução desautorizada das marcas institucionais;</li>
                  <li>Manter a autoria das soluções criadas com auxílio da Ella, retendo a propriedade do código e dos projetos que você desenvolve.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">4. Comunicações por E-mail e Link de Descadastro</h3>
                <p className="text-xs text-slate-300">
                  Caso você opte por receber comunicações técnicas ou avisos da Decode Analytics, garantimos que <strong>todo e qualquer e-mail conterá link visível e funcional de descadastro (opt-out) em um clique</strong>, sem custos e com processamento automático imediato.
                </p>
              </section>
            </div>
          )}

          {/* ======================================================== */}
          {/* ABA 3: TRANSPARÊNCIA & CONTATO (CDC E SUPORTE)            */}
          {/* ======================================================== */}
          {activeTab === 'consumer' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <section className="p-4 rounded-xl bg-amber-950/40 border border-amber-800/40">
                <div className="flex items-center gap-2 text-amber-300 font-semibold mb-1">
                  <Building2 className="w-4 h-4" />
                  Identificação do Desenvolvedor (Decreto nº 7.962/2013 e CDC)
                </div>
                <p className="text-xs text-slate-300">
                  Em respeito ao Artigo 2º do Decreto do Comércio Eletrônico e ao Código de Defesa do Consumidor,
                  disponibilizamos de forma clara e acessível todos os dados da entidade e criador responsável pela plataforma.
                </p>
              </section>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2">
                  <div className="text-slate-400 font-medium">Desenvolvedor & Criador</div>
                  <div className="text-white font-bold text-sm">Decode Analytics · Kaique Aurélio</div>
                  <div className="text-slate-400">Fundador & Desenvolvedor Líder: <strong>Kaique Aurélio</strong></div>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2">
                  <div className="text-slate-400 font-medium">Natureza da Plataforma</div>
                  <div className="text-white font-bold text-sm">Projeto de Software e IA</div>
                  <div className="text-slate-400">Atividade: Desenvolvimento de Inteligência Artificial e Analytics</div>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2">
                  <div className="text-slate-400 font-medium flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    Localização & Sede
                  </div>
                  <div className="text-white font-semibold">São Paulo - SP, Brasil</div>
                  <div className="text-slate-400">Operação e desenvolvimento em território nacional</div>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2">
                  <div className="text-slate-400 font-medium flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-amber-400" />
                    Canal Oficial de Atendimento (Suporte & SAC)
                  </div>
                  <div className="text-white font-semibold">
                    <a href="mailto:decoanalytics@outlook.com.br" className="text-brand-300 underline">
                      decoanalytics@outlook.com.br
                    </a>
                  </div>
                  <div className="text-slate-400">Atendimento de segunda a sexta-feira, das 09h às 18h (BRT).</div>
                </div>
              </div>

              <section className="space-y-3 pt-2">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-emerald-400" />
                  Direito de Arrependimento e Cancelamento Descomplicado (Art. 49 do CDC)
                </h3>
                <p className="text-xs text-slate-300">
                  Embora a Ella Ribeiro seja atualmente um serviço gratuito, asseguramos contratualmente que caso haja qualquer contratação futura de planos profissionais ou consultorias:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                  <li><strong>Prazo de Arrependimento de 7 Dias:</strong> Reembolso integral e imediato em até 7 dias corridos após a contratação, sem multas ou exigência de justificativa.</li>
                  <li><strong>Cancelamento Fácil no Mesmo Local:</strong> O cancelamento de qualquer serviço pode ser realizado diretamente no painel do usuário, com o mesmo número de cliques necessários para a adesão.</li>
                  <li><strong>Transparência em Renovações:</strong> Nenhuma assinatura será renovada de forma automática sem prévia notificação ostensiva por e-mail com antecedência mínima de 10 dias.</li>
                </ul>
              </section>
            </div>
          )}

          {/* ======================================================== */}
          {/* ABA 4: LICENÇAS & ACESSIBILIDADE                          */}
          {/* ======================================================== */}
          {activeTab === 'licenses' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <section className="p-4 rounded-xl bg-purple-950/40 border border-purple-800/40">
                <div className="flex items-center gap-2 text-purple-300 font-semibold mb-1">
                  <Sparkles className="w-4 h-4" />
                  Licenciamento, Propriedade e Acessibilidade (LBI e WCAG)
                </div>
                <p className="text-xs text-slate-300">
                  Garantia de integridade de direitos autorais de terceiros, transparência de código aberto e
                  conformidade com a Lei Brasileira de Inclusão da Pessoa com Deficiência (Lei nº 13.146/2015).
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">1. Licenciamento de Fontes, Código e Imagens</h3>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                  <li><strong>Código-fonte:</strong> Licenciado sob licença aberta MIT e dependências de código aberto devidamente creditadas e compatíveis.</li>
                  <li><strong>Tipografia:</strong> Família tipográfica <em>Inter</em> licenciada sob a SIL Open Font License (OFL 1.1) pelo Google Fonts.</li>
                  <li><strong>Avatar Oficial:</strong> Fotografia e composição visual da persona Ella Ribeiro gerada e editada exclusivamente para a Decode Analytics.</li>
                  <li><strong>Marcas de Terceiros:</strong> Não utilizamos marcas, logotipos ou nomes comerciais de clientes ou parceiros sem expressa e comprovada autorização por escrito.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">2. Conformidade com Acessibilidade Digital (WCAG 2.1 AA)</h3>
                <p className="text-xs text-slate-300">
                  Nos termos do Art. 63 da Lei nº 13.146/2015 (LBI), nosso ambiente digital é desenvolvido observando as diretrizes internacionais do W3C (Web Content Accessibility Guidelines):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs pt-1">
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                    <strong className="text-white block mb-1">Contraste de Cores:</strong>
                    Taxa mínima de contraste de 4.5:1 para leitura confortável em tema escuro.
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                    <strong className="text-white block mb-1">Navegação por Teclado:</strong>
                    Foco visível, ordem lógica de tabulação e atalhos via <kbd className="bg-slate-800 px-1 py-0.5 rounded border border-white/10">Tab</kbd>, <kbd className="bg-slate-800 px-1 py-0.5 rounded border border-white/10">Esc</kbd> e <kbd className="bg-slate-800 px-1 py-0.5 rounded border border-white/10">Enter</kbd>.
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                    <strong className="text-white block mb-1">Textos Alternativos:</strong>
                    Atributos <code>alt</code> e <code>aria-label</code> em todos os botões, avatares e elementos interativos.
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">3. Contratos de Processamento de Dados (DPA)</h3>
                <p className="text-xs text-slate-300">
                  Todos os provedores de infraestrutura utilizados (Render para hospedagem de servidores e NVIDIA NIM para inferência de IA) operam sob acordos rígidos de processamento de dados (Data Processing Agreements), proibindo o uso das suas mensagens privadas para treinamento público de modelos de terceiros.
                </p>
              </section>
            </div>
          )}
        </div>

        {/* Rodapé com botão de confirmação */}
        <footer className="px-5 py-3.5 border-t border-white/10 flex items-center justify-between bg-[#151922] text-xs">
          <div className="text-slate-400 hidden sm:block">
            Última atualização da documentação jurídica: Novembro de 2026
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold transition active:scale-[0.99] flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Entendido e Ciente
          </button>
        </footer>
      </div>
    </div>
  );
};
