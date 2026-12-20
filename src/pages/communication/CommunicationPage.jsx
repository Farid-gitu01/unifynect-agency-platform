import { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Plus, Search, Send, ShieldAlert } from 'lucide-react';
import { communicationService } from '../../services/communication.service.js';
import { clientsService } from '../../services/clients.service.js';
import { projectsService } from '../../services/projects.service.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDateTime } from '../../utils/formatters.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';

export function CommunicationPage() {
  const { activeUser, dataVersion, notify } = useAgency();
  const [conversations, setConversations] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState(null);
  const [draftMessage, setDraftMessage] = useState('');

  const [newThreadOpen, setNewThreadOpen] = useState(false);
  const [newThread, setNewThread] = useState({
    clientId: '',
    projectId: '',
    subject: '',
    initialMessage: '',
  });

  const loadData = async () => {
    const [conv, cl, prj] = await Promise.all([
      communicationService.list(),
      clientsService.list(),
      projectsService.list(),
    ]);
    setConversations(conv);
    setClients(cl);
    setProjects(prj);
    if (!activeId && conv.length) {
      setActiveId(conv[0].id);
    }
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const clientMap = useMemo(() => Object.fromEntries(clients.map((c) => [c.id, c])), [clients]);
  const projectMap = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      const clientName = clientMap[c.clientId]?.companyName || '';
      const projName = projectMap[c.projectId]?.name || '';
      return (
        !q ||
        c.subject.toLowerCase().includes(q) ||
        clientName.toLowerCase().includes(q) ||
        projName.toLowerCase().includes(q)
      );
    });
  }, [conversations, clientMap, projectMap, search]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) || filteredConversations[0] || null,
    [conversations, filteredConversations, activeId]
  );

  const handleSelectConversation = async (conv) => {
    setActiveId(conv.id);
    if (conv.unreadCount > 0) {
      await communicationService.markRead(conv.id);
      loadData();
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeConversation || !draftMessage.trim()) return;
    await communicationService.sendMessage(activeConversation.id, {
      sender: activeUser.name,
      senderRole: 'Agency',
      text: draftMessage.trim(),
    });
    setDraftMessage('');
    notify('Message saved to local communication simulation.');
    loadData();
  };

  const handleCreateThread = async (e) => {
    e.preventDefault();
    if (!newThread.clientId || !newThread.subject.trim()) {
      notify('Select a client and enter a thread subject.', 'error');
      return;
    }
    const now = new Date().toISOString().slice(0, 19);
    const created = await communicationService.create({
      clientId: newThread.clientId,
      projectId: newThread.projectId || null,
      subject: newThread.subject.trim(),
      unreadCount: 0,
      lastUpdated: now,
      messages: newThread.initialMessage.trim()
        ? [
            {
              id: `MSG-${Date.now()}`,
              sender: activeUser.name,
              senderRole: 'Agency',
              timestamp: now,
              text: newThread.initialMessage.trim(),
              status: 'Delivered (Demo)',
            },
          ]
        : [],
    });
    setNewThreadOpen(false);
    setActiveId(created.id);
    notify('Started new simulated conversation thread.');
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Communication"
        badge="COMMUNICATION SIMULATION"
        subtitle="Internal & client project discussions stored in local mock state (no Email, WhatsApp, or SMS)."
        actions={
          <button
            type="button"
            onClick={() => {
              setNewThread({
                clientId: clients[0]?.id || '',
                projectId: projects[0]?.id || '',
                subject: '',
                initialMessage: '',
              });
              setNewThreadOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Thread</span>
          </button>
        }
      />

      <div className="p-3.5 rounded-xl bg-[#151A17] border border-white/10 flex items-center gap-3 text-xs text-[#9CA3AF]">
        <ShieldAlert className="w-4 h-4 text-[#A3FF12] shrink-0" />
        <span>
          <strong className="text-white">Simulation Mode:</strong> Messages update local browser state only. Real-time sockets, email, and WhatsApp integrations are deferred to the backend phase.
        </span>
      </div>

      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Start a new client discussion thread."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[540px]">
          {/* Left Thread List */}
          <div className="lg:col-span-4 rounded-xl bg-[#151A17] border border-white/[0.08] flex flex-col overflow-hidden">
            <div className="p-3 border-b border-white/[0.08]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-xs text-white focus:outline-none focus:border-[#A3FF12]"
                />
              </div>
            </div>
            <div className="divide-y divide-white/[0.06] overflow-y-auto flex-1">
              {filteredConversations.map((conv) => {
                const isSelected = activeConversation?.id === conv.id;
                const lastMsg = conv.messages?.[conv.messages.length - 1];
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleSelectConversation(conv)}
                    className={`w-full p-4 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#A3FF12]/10 border-l-2 border-l-[#A3FF12]' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white truncate">
                        {clientMap[conv.clientId]?.companyName || conv.clientId}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#A3FF12] text-[#080B0A] font-mono text-[10px] font-bold">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#A3FF12] truncate mt-0.5">{conv.subject}</div>
                    {lastMsg && (
                      <p className="text-[11px] text-[#9CA3AF] truncate mt-1">{lastMsg.text}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Active Conversation */}
          <div className="lg:col-span-8 rounded-xl bg-[#151A17] border border-white/[0.08] flex flex-col overflow-hidden">
            {activeConversation ? (
              <>
                <div className="px-5 py-4 border-b border-white/[0.08] bg-[#0E1210] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">{activeConversation.subject}</div>
                    <div className="text-xs text-[#9CA3AF]">
                      {clientMap[activeConversation.clientId]?.fullName} (
                      {clientMap[activeConversation.clientId]?.companyName}) &middot;{' '}
                      {projectMap[activeConversation.projectId]?.name || 'General'}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-[#A3FF12]">
                    {activeConversation.id}
                  </span>
                </div>

                <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[400px]">
                  {(activeConversation.messages || []).map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3.5 rounded-xl max-w-[85%] text-xs ${
                        msg.senderRole === 'Agency'
                          ? 'ml-auto bg-[#A3FF12]/12 border border-[#A3FF12]/30'
                          : 'mr-auto bg-[#080B0A] border border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 mb-1">
                        <span className="font-semibold text-white">
                          {msg.sender}{' '}
                          <span className="text-[10px] font-mono text-[#72D92A]">
                            ({msg.senderRole})
                          </span>
                        </span>
                        <span className="text-[10px] font-mono text-[#9CA3AF]">
                          {formatDateTime(msg.timestamp)}
                        </span>
                      </div>
                      <p className="text-white/90 leading-relaxed">{msg.text}</p>
                      <div className="text-[10px] font-mono text-[#9CA3AF]/70 mt-1 text-right">
                        {msg.status}
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleSend}
                  className="p-4 border-t border-white/[0.08] bg-[#0E1210] flex gap-2.5"
                >
                  <input
                    type="text"
                    value={draftMessage}
                    onChange={(e) => setDraftMessage(e.target.value)}
                    placeholder="Type a simulated message..."
                    className={INPUT_CLASS}
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="p-10 text-center text-sm text-[#9CA3AF] m-auto">
                Select a conversation thread to inspect messages.
              </div>
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={newThreadOpen}
        onClose={() => setNewThreadOpen(false)}
        title="Start Simulated Thread"
        subtitle="COMMUNICATION DEMO"
      >
        <form onSubmit={handleCreateThread} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Client" required>
              <select
                value={newThread.clientId}
                onChange={(e) => setNewThread({ ...newThread, clientId: e.target.value })}
                className={INPUT_CLASS}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Project">
              <select
                value={newThread.projectId}
                onChange={(e) => setNewThread({ ...newThread, projectId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">General</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label="Subject" required>
            <input
              type="text"
              value={newThread.subject}
              onChange={(e) => setNewThread({ ...newThread, subject: e.target.value })}
              placeholder="Homepage Hero Wireframe Feedback"
              className={INPUT_CLASS}
            />
          </FormField>
          <FormField label="Initial Message">
            <textarea
              rows={3}
              value={newThread.initialMessage}
              onChange={(e) => setNewThread({ ...newThread, initialMessage: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setNewThreadOpen(false)}
              className="px-4 py-2 rounded-lg bg-[#080B0A] border border-white/15 text-xs text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Create Thread
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
