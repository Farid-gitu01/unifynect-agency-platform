import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderOpen,
  MessageSquare,
  Receipt,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { clientPortalService } from '../../services/clientPortal.service.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate, formatDateTime, formatFileSize, formatINR } from '../../utils/formatters.js';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export function ClientPortalPage() {
  const { activeRole, activePortalClientId, setActivePortalClientId, dataVersion, notify } =
    useAgency();
  const [portalData, setPortalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [replyText, setReplyText] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const targetId = activeRole === 'Client' ? undefined : activePortalClientId || undefined;
      const data = await clientPortalService.getPortalData(targetId);
      setPortalData(data);
    } catch (err) {
      notify(err.message || 'Unable to load client portal records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeRole, activePortalClientId, notify]);

  useEffect(() => {
    loadData();
  }, [loadData, dataVersion]);

  const handleSendClientReply = async (e, conversationId) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    try {
      await clientPortalService.reply(conversationId, replyText.trim());
      setReplyText('');
      notify('Message saved to conversation.');
      loadData();
    } catch (err) {
      notify(err.message || 'Failed to send reply.', 'error');
    }
  };

  if (loading) {
    return <div className="text-sm text-[#9CA3AF]">Loading authorized client portal...</div>;
  }

  const currentClient = portalData?.client;
  if (!currentClient) {
    return (
      <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-8 text-center text-sm text-[#9CA3AF]">
        No client record is assigned to this portal view yet.
      </div>
    );
  }

  const scopedProjects = portalData.projects || [];
  const scopedTasks = portalData.tasks || [];
  const scopedFiles = portalData.files || [];
  const scopedProposals = portalData.proposals || [];
  const scopedInvoices = portalData.invoices || [];
  const scopedConversations = portalData.conversations || [];
  const availableClients = portalData.availableClients || [];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#151A17] border border-white/[0.08] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#A3FF12]">
            <UserCheck className="w-4 h-4" />
            <span>CLIENT PORTAL VIEW &middot; {currentClient.code || currentClient.id}</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            Welcome, {currentClient.fullName}
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            {currentClient.companyName} &middot; {currentClient.location} &middot; Authorized records only
          </p>
        </div>

        {activeRole !== 'Client' && availableClients.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <label htmlFor="portalClientSwitch" className="text-xs font-mono text-[#9CA3AF]">
              Inspect Client Account:
            </label>
            <select
              id="portalClientSwitch"
              value={currentClient.id}
              onChange={(e) => setActivePortalClientId(e.target.value)}
              className="px-3.5 py-2 rounded-lg bg-[#080B0A] border border-[#A3FF12]/40 text-xs text-white focus:outline-none focus:border-[#A3FF12]"
            >
              {availableClients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} — {c.companyName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {[
          { id: 'overview', label: 'Project & Milestones' },
          { id: 'tasks', label: `Task Updates (${scopedTasks.length})` },
          { id: 'files', label: `Shared Files (${scopedFiles.length})` },
          { id: 'proposals', label: `Proposals (${scopedProposals.length})` },
          { id: 'invoices', label: `Invoices (${scopedInvoices.length})` },
          { id: 'messages', label: `Messages (${scopedConversations.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#A3FF12] text-[#080B0A] font-bold'
                : 'bg-[#151A17] text-[#9CA3AF] hover:text-white border border-white/[0.08]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#151A17] border border-white/[0.08]">
              <div className="text-xs text-[#9CA3AF]">Assigned Projects</div>
              <div className="font-display text-2xl font-bold text-[#A3FF12] mt-1">
                {scopedProjects.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#151A17] border border-white/[0.08]">
              <div className="text-xs text-[#9CA3AF]">Active Tasks</div>
              <div className="font-display text-2xl font-bold text-white mt-1">
                {scopedTasks.filter((t) => t.status !== 'Completed').length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#151A17] border border-white/[0.08]">
              <div className="text-xs text-[#9CA3AF]">Shared Files</div>
              <div className="font-display text-2xl font-bold text-white mt-1">
                {scopedFiles.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#151A17] border border-white/[0.08]">
              <div className="text-xs text-[#9CA3AF]">Invoices</div>
              <div className="font-display text-2xl font-bold text-white mt-1">
                {scopedInvoices.length}
              </div>
            </div>
          </div>

          {scopedProjects.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#151A17] border border-white/[0.08] text-center text-sm text-[#9CA3AF]">
              No projects currently assigned to {currentClient.companyName}.
            </div>
          ) : (
            <div className="space-y-5">
              {scopedProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-xl bg-[#151A17] border border-white/[0.08] p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-[#A3FF12]">{proj.code || proj.id}</span>
                      <h2 className="font-display text-xl font-bold text-white mt-0.5">{proj.name}</h2>
                      <p className="text-xs text-[#9CA3AF] mt-1">
                        {proj.category} &middot; {formatDate(proj.startDate)} &rarr;{' '}
                        {formatDate(proj.deadline)}
                      </p>
                    </div>
                    <StatusBadge value={proj.status} />
                  </div>

                  <p className="text-sm text-white/90">{proj.description}</p>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#9CA3AF]">Overall Completion</span>
                      <span className="font-mono font-bold text-[#A3FF12]">{proj.progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#080B0A] overflow-hidden">
                      <div className="h-full bg-[#A3FF12]" style={{ width: `${proj.progress}%` }} />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-mono uppercase tracking-wider text-[#9CA3AF] mb-2.5">
                      Project Milestones
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      {[
                        { label: '01 Discovery & Scope', threshold: 20 },
                        { label: '02 UI/UX Design', threshold: 45 },
                        { label: '03 Engineering & QA', threshold: 80 },
                        { label: '04 Launch & Handover', threshold: 100 },
                      ].map((ms) => {
                        const done = proj.progress >= ms.threshold;
                        return (
                          <div
                            key={ms.label}
                            className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                              done
                                ? 'bg-[#A3FF12]/10 border-[#A3FF12]/35 text-white'
                                : 'bg-[#080B0A] border-white/[0.06] text-[#9CA3AF]'
                            }`}
                          >
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                done ? 'text-[#A3FF12]' : 'text-white/20'
                              }`}
                            />
                            <span>{ms.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'tasks' && (
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Task Updates</h2>
          {scopedTasks.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No tasks linked to your projects yet.</p>
          ) : (
            scopedTasks.map((t) => (
              <div
                key={t.id}
                className="p-3.5 rounded-lg bg-[#080B0A] border border-white/[0.06] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium text-white">{t.title}</div>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">
                    {t.description} &middot; Due {formatDate(t.dueDate)}
                  </div>
                </div>
                <StatusBadge value={t.status} />
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'files' && (
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#A3FF12]" />
            <h2 className="font-display text-base font-bold text-white">Shared Files</h2>
          </div>
          {scopedFiles.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No shared files uploaded for your account yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {scopedFiles.map((f) => (
                <div
                  key={f.id}
                  className="p-4 rounded-lg bg-[#080B0A] border border-white/[0.06] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-white truncate">{f.name}</span>
                    <StatusBadge value={f.category} tone="electric" />
                  </div>
                  <div className="text-xs text-[#9CA3AF]">{f.description}</div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#9CA3AF]/80">
                    <span>
                      {formatFileSize(f.size)} &middot; Uploaded {formatDate(f.uploadedAt)}
                    </span>
                    {f.secureUrl && (
                      <a
                        href={f.secureUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#A3FF12] hover:underline"
                      >
                        Open <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'proposals' && (
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#A3FF12]" />
            <h2 className="font-display text-base font-bold text-white">Proposal Overview</h2>
          </div>
          {scopedProposals.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No proposals linked to your client profile.</p>
          ) : (
            scopedProposals.map((prp) => (
              <div
                key={prp.id}
                className="p-4 rounded-lg bg-[#080B0A] border border-white/[0.06] space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{prp.title}</div>
                    <div className="text-xs text-[#9CA3AF]">
                      {prp.timeline} &middot; Est. {formatINR(prp.estimatedBudget)}
                    </div>
                  </div>
                  <StatusBadge value={prp.status} />
                </div>
                <p className="text-xs text-[#9CA3AF]">{prp.scope}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#A3FF12]" />
            <h2 className="font-display text-base font-bold text-white">Invoice Overview</h2>
          </div>
          {scopedInvoices.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No invoices issued for your account.</p>
          ) : (
            scopedInvoices.map((inv) => (
              <div
                key={inv.id}
                className="p-4 rounded-lg bg-[#080B0A] border border-white/[0.06] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="font-mono text-xs text-[#A3FF12]">{inv.invoiceNumber}</div>
                  <div className="text-sm font-semibold text-white mt-0.5">{formatINR(inv.total)}</div>
                  <div className="text-xs text-[#9CA3AF]">
                    Issued {formatDate(inv.issueDate)} &middot; Due {formatDate(inv.dueDate)}
                  </div>
                </div>
                <StatusBadge value={inv.status} />
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'messages' && (
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#A3FF12]" />
              <h2 className="font-display text-base font-bold text-white">Communication History</h2>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#9CA3AF]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A3FF12]" /> Persisted Thread
            </span>
          </div>
          {scopedConversations.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No active conversation threads for this client.</p>
          ) : (
            scopedConversations.map((conv) => (
              <div
                key={conv.id}
                className="p-4 rounded-xl bg-[#080B0A] border border-white/[0.06] space-y-3"
              >
                <div className="text-sm font-semibold text-white">{conv.subject}</div>
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {(conv.messages || []).map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-lg text-xs ${
                        msg.senderRole === 'Client'
                          ? 'bg-[#A3FF12]/10 border border-[#A3FF12]/25 ml-6'
                          : 'bg-[#151A17] border border-white/[0.06] mr-6'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-white">
                          {msg.sender} ({msg.senderRole})
                        </span>
                        <span className="text-[10px] font-mono text-[#9CA3AF]">
                          {formatDateTime(msg.timestamp)}
                        </span>
                      </div>
                      <p className="text-white/90">{msg.text}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={(e) => handleSendClientReply(e, conv.id)} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 px-3 py-2 rounded-lg bg-[#151A17] border border-white/10 text-xs text-white focus:outline-none focus:border-[#A3FF12]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
