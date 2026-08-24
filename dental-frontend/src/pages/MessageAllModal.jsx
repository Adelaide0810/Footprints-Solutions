import React, { useState, useEffect } from 'react';
import API_BASE_URL from '../config';

// ============================================================
// MessageAllModal
// A shared, reusable modal for sending one SMS to MANY recipients
// at once. Used from both ReceptionistPage (pending bills) and
// AdminManagementPage (patient records).
//
// Props:
//   recipients — array of { name, phone, patientCode } objects.
//                Already de-duplicated and filtered by the caller
//                (e.g. only patients with a phone number on file).
//   sender     — { username, role }
//   onClose    — () => void
//
// Usage:
//   <MessageAllModal recipients={recipientList} sender={{ username, role: 'receptionist' }} onClose={() => setShowMessageAll(false)} />
// ============================================================

const TEMPLATES = [
    {
        id: 'appointment_reminder',
        label: '📅 Appointment Reminder',
        build: () => `Hello, this is a reminder of your upcoming appointment at  Dental Clinic. Please arrive 10 minutes early. Call us if you need to reschedule.`,
    },
    {
        id: 'bill_ready',
        label: '🧾 Bill Ready for Payment',
        build: () => `Hello, your treatment bill at  Dental Clinic is ready. Kindly visit the front desk to complete payment at your convenience.`,
    },
    {
        id: 'review_followup',
        label: '🦷 Review Follow-Up',
        build: () => `Hello, it's time for your follow-up review at  Dental Clinic. Please call us to book a convenient slot.`,
    },
    {
        id: 'closure_notice',
        label: '🏥 Clinic Closure / Holiday Notice',
        build: () => `Dear patient, please note  Dental Clinic will be closed on [date]. We apologise for any inconvenience and look forward to seeing you when we reopen,`,
    },
    {
        id: 'custom',
        label: '✏️ Custom Message',
        build: () => '',
    },
];

const MAX_CHARS = 459;

const MessageAllModal = ({ recipients = [], sender, onClose }) => {
    const [selectedTemplateId, setSelectedTemplateId] = useState('custom');
    const [messageBody, setMessageBody]                = useState('');
    const [checkedPhones, setCheckedPhones]             = useState(new Set());
    const [sending, setSending]                         = useState(false);
    const [progress, setProgress]                        = useState({ sent: 0, failed: 0, total: 0 });
    const [resultSummary, setResultSummary]             = useState(null); // { sentCount, failedCount, failures }
    const [step, setStep]                                = useState('compose'); // 'compose' | 'confirm' | 'result'

    // Recipients that actually have a usable phone number on file
    const validRecipients = recipients.filter(r => r.phone && r.phone.trim().length > 0);
    const skippedCount    = recipients.length - validRecipients.length;

    // Default: everyone with a phone number is checked
    useEffect(() => {
        setCheckedPhones(new Set(validRecipients.map(r => r.phone)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [recipients.length]);

    useEffect(() => {
        const template = TEMPLATES.find(t => t.id === selectedTemplateId);
        if (template) setMessageBody(template.build());
    }, [selectedTemplateId]);

    if (!recipients || recipients.length === 0) return null;

    const toggleRecipient = (phone) => {
        setCheckedPhones(prev => {
            const next = new Set(prev);
            if (next.has(phone)) next.delete(phone);
            else next.add(phone);
            return next;
        });
    };

    const toggleAll = () => {
        if (checkedPhones.size === validRecipients.length) {
            setCheckedPhones(new Set());
        } else {
            setCheckedPhones(new Set(validRecipients.map(r => r.phone)));
        }
    };

    const selectedRecipients = validRecipients.filter(r => checkedPhones.has(r.phone));
    const charsUsed = messageBody.length;
    const overLimit = charsUsed > MAX_CHARS;

    const handleProceedToConfirm = (e) => {
        e.preventDefault();
        if (selectedRecipients.length === 0) return;
        if (!messageBody.trim()) return;
        setStep('confirm');
    };

    const handleConfirmSend = async () => {
        setSending(true);
        setProgress({ sent: 0, failed: 0, total: selectedRecipients.length });

        try {
            const res = await fetch(`${API_BASE_URL}/messaging.php`, {
                method: 'POST',
                mode: 'cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'SEND_BULK_SMS',
                    message: messageBody.trim(),
                    templateUsed: TEMPLATES.find(t => t.id === selectedTemplateId)?.label || 'Custom',
                    sentBy: sender?.username || 'Unknown',
                    sentByRole: sender?.role || 'unknown',
                    recipients: selectedRecipients.map(r => ({
                        phone: r.phone,
                        patientName: r.name,
                        patientCode: r.patientCode || '',
                    })),
                }),
            });
            const data = await res.json();
            setProgress({ sent: data.sentCount || 0, failed: data.failedCount || 0, total: selectedRecipients.length });
            setResultSummary(data);
        } catch (err) {
            setResultSummary({ success: false, sentCount: 0, failedCount: selectedRecipients.length, failures: [], message: `Could not reach the server. ${err.message}` });
        } finally {
            setSending(false);
            setStep('result');
        }
    };

    const focus = (e) => {
        e.target.style.borderColor = 'rgba(45,212,191,0.7)';
        e.target.style.boxShadow   = '0 0 0 3px rgba(45,212,191,0.15)';
    };
    const blur = (e) => {
        e.target.style.borderColor = 'rgba(51,65,85,0.8)';
        e.target.style.boxShadow   = 'inset 0 1px 3px rgba(0,0,0,0.3)';
    };

    return (
        <div onClick={step === 'compose' ? onClose : undefined} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', backdropFilter: 'blur(10px)' }}>
            <div onClick={e => e.stopPropagation()}
                style={{ background: 'linear-gradient(160deg, #0a1f1a 0%, #0d2620 100%)', border: '1px solid rgba(20,184,166,0.2)', borderRadius: '20px', padding: '0', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 32px 80px rgba(0,0,0,0.7)' }}>

                {/* ── Header ── */}
                <div style={{ padding: '24px 28px 20px', borderBottom: '1px solid rgba(51,65,85,0.4)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <div style={{ fontSize: '10px', color: '#2dd4bf', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '5px' }}>📣 Message All</div>
                        <h2 style={{ margin: 0, color: '#f1f5f9', fontSize: '19px', fontWeight: '700' }}>
                            {step === 'compose' && `Bulk Message`}
                            {step === 'confirm' && `Confirm Send`}
                            {step === 'result' && `Send Complete`}
                        </h2>
                    </div>
                    {step !== 'result' && (
                        <button type="button" onClick={onClose} style={{ background: 'rgba(51,65,85,0.5)', border: '1px solid rgba(71,85,105,0.5)', color: '#94a3b8', width: '34px', height: '34px', borderRadius: '9px', cursor: 'pointer', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>✕</button>
                    )}
                </div>

                {/* ── STEP 1: COMPOSE ── */}
                {step === 'compose' && (
                    <form onSubmit={handleProceedToConfirm} style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>

                        {skippedCount > 0 && (
                            <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '10px', padding: '10px 14px', color: '#fbbf24', fontSize: '12px', display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                                <span>⚠️</span>{skippedCount} of {recipients.length} recipient(s) have no phone number on file and will be skipped.
                            </div>
                        )}

                        {/* Recipient picker */}
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <label style={{ fontSize: '10px', color: '#475569', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase' }}>👥 Recipients</label>
                                <button type="button" onClick={toggleAll} style={{ background: 'none', border: 'none', color: '#22d3ee', fontSize: '11px', cursor: 'pointer', fontWeight: '600', fontFamily: 'inherit' }}>
                                    {checkedPhones.size === validRecipients.length ? 'Deselect All' : 'Select All'}
                                </button>
                            </div>
                            <div style={{ maxHeight: '160px', overflowY: 'auto', background: 'rgba(2,8,23,0.5)', border: '1px solid rgba(51,65,85,0.6)', borderRadius: '10px', padding: '6px' }}>
                                {validRecipients.map((r, idx) => (
                                    <label key={r.phone + idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '7px', cursor: 'pointer', fontSize: '13px', color: '#e2e8f0', transition: 'background 0.15s' }}
                                        onMouseOver={e => e.currentTarget.style.background = 'rgba(16,185,129,0.07)'}
                                        onMouseOut={e => e.currentTarget.style.background = 'transparent'}>
                                        <input type="checkbox" checked={checkedPhones.has(r.phone)} onChange={() => toggleRecipient(r.phone)} style={{ accentColor: '#10b981', width: '15px', height: '15px', cursor: 'pointer', flexShrink: 0 }} />
                                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
                                        <span style={{ color: '#475569', fontSize: '11px', fontFamily: 'monospace', flexShrink: 0 }}>{r.phone}</span>
                                    </label>
                                ))}
                            </div>
                            <div style={{ fontSize: '11px', color: '#475569', marginTop: '6px' }}>{checkedPhones.size} of {validRecipients.length} selected</div>
                        </div>

                        {/* Template selector */}
                        <div>
                            <label style={{ fontSize: '10px', color: '#475569', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>📋 Message Template</label>
                            <select
                                value={selectedTemplateId}
                                onChange={e => setSelectedTemplateId(e.target.value)}
                                style={{ width: '100%', padding: '11px 14px', background: 'rgba(2,8,23,0.7)', border: '1px solid rgba(51,65,85,0.8)', borderRadius: '10px', color: '#f1f5f9', fontSize: '14px', fontFamily: 'inherit', outline: 'none', cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center', paddingRight: '40px', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.3)', boxSizing: 'border-box' }}
                                onFocus={focus} onBlur={blur}
                            >
                                {TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                            </select>
                            <div style={{ fontSize: '11px', color: '#475569', marginTop: '6px' }}>Templates use generic greetings since this message goes to multiple people.</div>
                        </div>

                        {/* Message body */}
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
                                <label style={{ fontSize: '10px', color: '#475569', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase' }}>💬 Message</label>
                                <span style={{ fontSize: '11px', color: overLimit ? '#f87171' : '#334155' }}>{charsUsed} / {MAX_CHARS}</span>
                            </div>
                            <textarea
                                value={messageBody}
                                onChange={e => setMessageBody(e.target.value)}
                                placeholder="Type your message here..."
                                rows={5}
                                style={{ width: '100%', padding: '11px 14px', background: 'rgba(2,8,23,0.7)', border: `1px solid ${overLimit ? 'rgba(239,68,68,0.6)' : 'rgba(51,65,85,0.8)'}`, borderRadius: '10px', color: '#f1f5f9', fontSize: '14px', fontFamily: 'inherit', outline: 'none', resize: 'vertical', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.3)', boxSizing: 'border-box', lineHeight: '1.5' }}
                                onFocus={focus} onBlur={blur}
                            />
                        </div>

                        <button type="submit" disabled={overLimit || checkedPhones.size === 0 || !messageBody.trim()} style={{
                            padding: '13px', background: (overLimit || checkedPhones.size === 0 || !messageBody.trim()) ? 'rgba(51,65,85,0.6)' : 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
                            color: '#fff', border: '1px solid rgba(20,184,166,0.4)', borderRadius: '11px',
                            cursor: (overLimit || checkedPhones.size === 0 || !messageBody.trim()) ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontWeight: '700',
                            fontSize: '15px', letterSpacing: '0.02em',
                            boxShadow: (overLimit || checkedPhones.size === 0) ? 'none' : '0 4px 18px rgba(37,99,235,0.35)',
                            transition: 'all 0.2s',
                        }}>
                            Continue to Review ({checkedPhones.size} recipient{checkedPhones.size !== 1 ? 's' : ''}) →
                        </button>
                    </form>
                )}

                {/* ── STEP 2: CONFIRM ── */}
                {step === 'confirm' && (
                    <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                        <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
                            <div style={{ fontSize: '28px', marginBottom: '8px' }}>📤</div>
                            <div style={{ color: '#fbbf24', fontWeight: '700', fontSize: '15px', marginBottom: '4px' }}>
                                You're about to message {selectedRecipients.length} patient{selectedRecipients.length !== 1 ? 's' : ''}
                            </div>
                            <div style={{ color: '#92400e', fontSize: '12px' }}>This action cannot be undone once sent.</div>
                        </div>

                        <div style={{ background: 'rgba(2,8,23,0.5)', border: '1px solid rgba(51,65,85,0.5)', borderRadius: '10px', padding: '14px 16px' }}>
                            <div style={{ fontSize: '10px', color: '#475569', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>Message Preview</div>
                            <div style={{ color: '#e2e8f0', fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>{messageBody}</div>
                        </div>

                        {sending && (
                            <div style={{ textAlign: 'center', padding: '10px' }}>
                                <div style={{ color: '#22d3ee', fontSize: '13px', fontWeight: '600' }}>⏳ Sending messages… please don't close this window.</div>
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button type="button" onClick={() => setStep('compose')} disabled={sending} style={{ flex: 1, padding: '13px', background: 'rgba(51,65,85,0.6)', border: '1px solid rgba(71,85,105,0.5)', color: '#94a3b8', borderRadius: '11px', cursor: sending ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontWeight: '600', fontSize: '14px' }}>
                                ← Back to Edit
                            </button>
                            <button type="button" onClick={handleConfirmSend} disabled={sending} style={{ flex: 1, padding: '13px', background: sending ? 'rgba(51,65,85,0.6)' : 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)', color: '#fff', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '11px', cursor: sending ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontWeight: '700', fontSize: '14px', boxShadow: sending ? 'none' : '0 4px 18px rgba(220,38,38,0.35)' }}>
                                {sending ? 'Sending…' : `Send to ${selectedRecipients.length}`}
                            </button>
                        </div>
                    </div>
                )}

                {/* ── STEP 3: RESULT ── */}
                {step === 'result' && resultSummary && (
                    <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '40px', marginBottom: '10px' }}>{progress.failed === 0 ? '✅' : progress.sent === 0 ? '⚠️' : '⚠️'}</div>
                            <div style={{ color: '#f1f5f9', fontWeight: '700', fontSize: '17px', marginBottom: '6px' }}>
                                {progress.sent} sent{progress.failed > 0 ? `, ${progress.failed} failed` : ''}
                            </div>
                            <div style={{ color: '#64748b', fontSize: '13px' }}>out of {progress.total} recipient{progress.total !== 1 ? 's' : ''}</div>
                        </div>

                        {resultSummary.failures && resultSummary.failures.length > 0 && (
                            <div style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '10px', padding: '14px 16px', maxHeight: '160px', overflowY: 'auto' }}>
                                <div style={{ fontSize: '10px', color: '#f87171', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '10px' }}>Failed Recipients</div>
                                {resultSummary.failures.map((f, idx) => (
                                    <div key={idx} style={{ fontSize: '12px', color: '#fca5a5', padding: '5px 0', borderBottom: idx < resultSummary.failures.length - 1 ? '1px solid rgba(239,68,68,0.1)' : 'none' }}>
                                        <strong>{f.name}</strong> ({f.phone || 'no number'}) — {f.reason}
                                    </div>
                                ))}
                            </div>
                        )}

                        {!resultSummary.failures && resultSummary.message && (
                            <div style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '10px', padding: '12px 14px', color: '#fca5a5', fontSize: '13px' }}>
                                {resultSummary.message}
                            </div>
                        )}

                        <button type="button" onClick={onClose} style={{ padding: '13px', background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)', color: '#fff', border: '1px solid rgba(20,184,166,0.4)', borderRadius: '11px', cursor: 'pointer', fontFamily: 'inherit', fontWeight: '700', fontSize: '14px' }}>
                            Done
                        </button>
                    </div>
                )}

            </div>
        </div>
    );
};

export default MessageAllModal;
