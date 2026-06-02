import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Send } from 'lucide-react';
import { useAllConversations, useConversation, useSendMessage, useMarkMessageRead } from '@/hooks/useMessages';
import { usePatients } from '@/hooks/usePatients';
import { useAuthStore } from '@/stores/authStore';
import { formatDateTime, cn, getInitials } from '@/lib/utils';
import type { PatientWithId } from '@efrat/types';

export function MessagesPage() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { data: allMessages = [] } = useAllConversations();
  const { data: patients = [] } = usePatients();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversation = [] } = useConversation(selectedPatientId ?? undefined);
  const { mutate: sendMessage, isPending } = useSendMessage();
  const { mutate: markRead } = useMarkMessageRead();

  // Derive conversation list from all messages
  const patientIds = new Set<string>();
  allMessages.forEach((m) => {
    if (m.senderRole === 'patient') patientIds.add(m.senderId);
    else patientIds.add(m.receiverId);
  });

  // Get unread counts
  const unreadByPatient: Record<string, number> = {};
  allMessages.forEach((m) => {
    if (m.receiverId === user?.uid && !m.readAt) {
      const patientId = m.senderId;
      unreadByPatient[patientId] = (unreadByPatient[patientId] ?? 0) + 1;
    }
  });

  const conversationPatients: PatientWithId[] = patients.filter((p) => patientIds.has(p.id));

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);

  // Mark messages as read when conversation is opened
  useEffect(() => {
    if (!selectedPatientId) return;
    conversation.forEach((m) => {
      if (m.receiverId === user?.uid && !m.readAt) {
        markRead(m.id);
      }
    });
  }, [selectedPatientId, conversation, user?.uid, markRead]);

  function handleSend() {
    if (!selectedPatientId || !messageText.trim()) return;
    sendMessage({ receiverId: selectedPatientId, text: messageText.trim() });
    setMessageText('');
  }

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  return (
    <div className="flex gap-5 h-[calc(100vh-120px)]">
      {/* Conversation list */}
      <div className="w-72 bg-white rounded-xl border border-gray-100 shadow-sm flex flex-col">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">{t('messages.title')}</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversationPatients.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-sm text-gray-500">
              {t('messages.noConversations')}
            </div>
          ) : (
            conversationPatients.map((patient) => {
              const unread = unreadByPatient[patient.id] ?? 0;
              const lastMsg = allMessages.find(
                (m) => m.senderId === patient.id || m.receiverId === patient.id
              );
              return (
                <button
                  key={patient.id}
                  onClick={() => setSelectedPatientId(patient.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-50',
                    selectedPatientId === patient.id && 'bg-blue-50'
                  )}
                >
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 text-sm font-semibold flex-shrink-0">
                    {getInitials(patient.firstName, patient.lastName)}
                  </div>
                  <div className="flex-1 min-w-0 text-right">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {patient.firstName} {patient.lastName}
                      </p>
                      {unread > 0 && (
                        <span className="w-5 h-5 bg-blue-600 text-white rounded-full text-xs flex items-center justify-center flex-shrink-0">
                          {unread}
                        </span>
                      )}
                    </div>
                    {lastMsg && (
                      <p className="text-xs text-gray-500 truncate mt-0.5">{lastMsg.text}</p>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Thread */}
      <div className="flex-1 bg-white rounded-xl border border-gray-100 shadow-sm flex flex-col">
        {!selectedPatientId ? (
          <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
            בחר שיחה להתחלה
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-gray-100 flex items-center gap-3">
              <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 text-sm font-semibold">
                {selectedPatient && getInitials(selectedPatient.firstName, selectedPatient.lastName)}
              </div>
              <div>
                <p className="font-medium text-gray-900 text-sm">
                  {selectedPatient?.firstName} {selectedPatient?.lastName}
                </p>
                <p className="text-xs text-gray-500" dir="ltr">{selectedPatient?.email}</p>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {conversation.map((msg) => {
                const isTherapist = msg.senderRole === 'admin';
                return (
                  <div key={msg.id} className={cn('flex', isTherapist ? 'justify-start' : 'justify-end')}>
                    <div className={cn(
                      'max-w-[65%] rounded-2xl px-4 py-2.5 text-sm',
                      isTherapist ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'
                    )}>
                      <p>{msg.text}</p>
                      <p className={cn('text-xs mt-1', isTherapist ? 'text-blue-200' : 'text-gray-400')}>
                        {formatDateTime(msg.sentAt)}
                        {!isTherapist && msg.readAt && ' · נקרא'}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
            <div className="border-t border-gray-100 p-4 flex gap-3">
              <input
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder={t('messages.placeholder')}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleSend}
                disabled={isPending || !messageText.trim()}
                className="p-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
