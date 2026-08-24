import React, { useState, useEffect } from 'react';
import API_BASE_URL from '../config'; // Imported configuration to fix network routing

// ============================================================
// MessagePatientModal
// A shared, reusable modal for sending an SMS to a patient.
// Used from both ReceptionistPage and AdminManagementPage.
//
// Props:
//   patient    — { unique_code | patientCode, first_name/patientName, last_name, contact/patientContact }
//   sender     — { username, role }   e.g. { username: 'frontdesk1', role: 'receptionist' }
//   onClose    — () => void
//
// Usage:
//   <MessagePatientModal patient={selectedPatient} sender={{ username, role: 'receptionist' }} onClose={() => setShowMsg(false)} />
// ============================================================



const TEMPLATES = [
    {
        id: 'appointment_reminder',
        label: '📅 Appointment Reminder',
        build: (name) => `Hello ${name}, this is a reminder of your upcoming appointment at  Dental Clinic. Please arrive 10 minutes early. Call us if you need to reschedule.`,
    },
    {
        id: 'bill_ready',
        label: '🧾 Bill Ready for Payment',
        build: (name) => `Hello ${name}, your treatment bill at  Dental Clinic is ready. Kindly visit the front desk to complete payment at your convenience.`,
    },
    {
        id: 'review_followup',
        label: '🦷 Review Follow-Up',
        build: (name) => `Hello ${name}, it's time for your follow-up appointment at  Dental Clinic. Please let us know which day works best for you to see the doctor.`,
    }
];

const MessagePatientModal = ({ patient, sender, onClose }) => {
    // ─── RULE OF HOOKS FIX: ALL HOOK DECLARATIONS MOVED TO THE ABSOLUTE TOP ───
    const [messageText, setMessageText] = useState('');
    const [selectedTemplate, setSelectedTemplate] = useState('');
    const [sending, setSending] = useState(false);
    const [resultMsg, setResultMsg] = useState(null);

    const charLimit = 480;
    const overLimit = messageText.length > charLimit;

    // Extracting properties safely before conditional return evaluates
    const pName = patient ? (patient.first_name ? `${patient.first_name} ${patient.last_name || ''}` : (patient.patientName || 'Patient')) : 'Patient';
    const pContact = patient ? (patient.contact || patient.patientContact || '') : '';
    const pCode = patient ? (patient.unique_code || patient.patientCode || '') : '';

    // Line 67: System hook now runs predictably on every single execution frame
    useEffect(() => {
        if (patient) {
            const firstNameOnly = patient.first_name || (patient.patientName ? patient.patientName.split(' ')[0] : 'Patient');
            setMessageText(TEMPLATES[0].build(firstNameOnly));
            setSelectedTemplate(TEMPLATES[0].id);
            setResultMsg(null);
        }
    }, [patient]);

    // ─── CRITICAL FIX: EARLY EXIT BALANCED SAFELY BELOW ALL ACTIVE HOOKS ───
    if (!patient) return null;

    const handleTemplateChange = (id) => {
        setSelectedTemplate(id);
        const template = TEMPLATES.find(t => t.id === id);
        if (template) {
            const firstNameOnly = patient.first_name || (patient.patientName ? patient.patientName.split(' ')[0] : 'Patient');
            setMessageText(template.build(firstNameOnly));
        } else {
            setMessageText('');
        }
    };

    const handleSendSms = async (e) => {
        e.preventDefault();
        if (!pContact) {
            setResultMsg({ ok: false, text: 'This patient does not have a valid contact phone number logged.' });
            return;
        }
        setSending(true);
        setResultMsg(null);

        try {
            const response = await fetch(`${API_BASE_URL}/sms_service.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    phone: pContact,
                    message: messageText,
                    patientCode: pCode,
                    senderRole: sender?.role || 'Staff',
                    senderUsername: sender?.username || 'user'
                })
            });

            const data = await response.json();
            if (data.success) {
                setResultMsg({ ok: true, text: 'SMS payload dispatched successfully over the carrier gateway.' });
                setTimeout(() => {
                    onClose();
                }, 2000);
            } else {
                setResultMsg({ ok: false, text: data.message || 'Gateway rejected message payload.' });
            }
        } catch (error) {
            setResultMsg({ ok: false, text: 'Failed to communicate with local network SMS service endpoint.' });
        } finally {
            setSending(false);
        }
    };

    return (
        <div style={styles.modalOverlay}>
            <div style={styles.modalContent}>
                <div style={styles.modalHeader}>
                    <h3 style={{ margin: 0, color: '#fff', fontSize: '16px', fontWeight: '600' }}>✉️ Send Message to Patient</h3>
                    <button onClick={onClose} style={styles.closeBtn}>&times;</button>
                </div>

                <form onSubmit={handleSendSms} style={styles.modalBody}>
                    <div style={styles.infoRow}>
                        <span style={styles.label}>Patient:</span>
                        <span style={styles.value}>{pName} ({pCode || 'N/A'})</span>
                    </div>
                    <div style={styles.infoRow}>
                        <span style={styles.label}>Destination:</span>
                        <span style={styles.value}>{pContact || '⚠️ No Phone Number'}</span>
                    </div>

                    <div style={styles.fieldWrapper}>
                        <label style={styles.inputLabel}>Select Message Template</label>
                        <select 
                            value={selectedTemplate}
                            onChange={(e) => handleTemplateChange(e.target.value)}
                            style={styles.selectStyle}
                        >
                            {TEMPLATES.map(t => (
                                <option key={t.id} value={t.id}>{t.label}</option>
                            ))}
                            <option value="custom">✍️ Custom Message (Blank)</option>
                        </select>
                    </div>

                    <div style={styles.fieldWrapper}>
                        <label style={styles.inputLabel}>Message Text Body</label>
                        <textarea
                            rows="5"
                            value={messageText}
                            onChange={(e) => setMessageText(e.target.value)}
                            style={{
                                ...styles.textareaStyle,
                                borderColor: overLimit ? '#ef4444' : '#334155'
                            }}
                            required
                        />
                        <div style={{
                            ...styles.charCount,
                            color: overLimit ? '#ef4444' : '#64748b'
                        }}>
                            Characters: {messageText.length}/{charLimit} ({Math.ceil(messageText.length / 160)} SMS Unit)
                        </div>
                    </div>

                    {resultMsg && (
                        <div style={{
                            border: `1px solid ${resultMsg.ok ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'}`,
                            borderRadius: '10px', padding: '11px 14px',
                            color: resultMsg.ok ? '#34d399' : '#fca5a5',
                            fontSize: '13px', display: 'flex', alignItems: 'flex-start', gap: '8px', lineHeight: '1.5'
                        }}>
                            <span>{resultMsg.ok ? '✓' : '⚠️'}</span>{resultMsg.text}
                        </div>
                    )}

                    <button type="submit" disabled={sending || overLimit} style={{
                        padding: '13px', background: sending || overLimit ? 'rgba(51,65,85,0.6)' : 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
                        color: '#fff', border: '1px solid rgba(20,184,166,0.4)', borderRadius: '11px',
                        cursor: sending || overLimit ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontWeight: '700',
                        fontSize: '15px', letterSpacing: '0.02em',
                        boxShadow: sending || overLimit ? 'none' : '0 4px 18px rgba(13,148,136,0.35)',
                        transition: 'all 0.2s',
                        marginTop: '10px'
                    }}>
                        {sending ? 'Sending via Gateway...' : '🚀 Dispatch SMS'}
                    </button>
                </form>
            </div>
        </div>
    );
};

const styles = {
    modalOverlay: {
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)', display: 'flex',
        justifyContent: 'center', alignItems: 'center', zIndex: 10000,
        backdropFilter: 'blur(4px)'
    },
    modalContent: {
        background: '#11241f', border: '1px solid rgba(45, 212, 191, 0.15)',
        borderRadius: '16px', width: '500px', maxWidth: '90%',
        boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)'
    },
    modalHeader: {
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '16px 20px', borderBottom: '1px solid rgba(45, 212, 191, 0.15)'
    },
    closeBtn: {
        background: 'none', border: 'none', color: '#7fd9c4', fontSize: '24px',
        cursor: 'pointer', lineHeight: 1
    },
    modalBody: { padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' },
    infoRow: { display: 'flex', fontSize: '13px', borderBottom: '1px solid rgba(45,212,191,0.1)', paddingBottom: '8px' },
    label: { width: '90px', color: '#7fd9c4', fontWeight: '600' },
    value: { color: '#f8fafc', fontWeight: '500' },
    fieldWrapper: { display: 'flex', flexDirection: 'column', gap: '6px' },
    inputLabel: { fontSize: '12px', color: '#7fd9c4', fontWeight: '600' },
    selectStyle: { background: '#06120f', border: '1px solid rgba(45,212,191,0.2)', borderRadius: '8px', padding: '10px 12px', color: '#e2e8f0', outline: 'none', fontSize: '13px' },
    textareaStyle: { background: '#06120f', border: '1px solid rgba(45,212,191,0.2)', borderRadius: '8px', padding: '12px', color: '#e2e8f0', outline: 'none', fontSize: '13px', resize: 'vertical', fontFamily: 'inherit', lineHeight: '1.5' },
    charCount: { textAlign: 'right', fontSize: '11px', marginTop: '2px' }
};

export default MessagePatientModal;