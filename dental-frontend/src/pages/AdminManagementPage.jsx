import React, { useState, useEffect, useCallback } from 'react';
import MessagePatientModal from './MessagePatientModal';
import MessageAllModal from './MessageAllModal';
import API_BASE_URL from '../config'; // Imported configuration to fix network routing

// ─── Role definitions ────────────────────────────────────────────────────────
const ROLES = [
    { id: 'receptionist', label: 'Receptionist', icon: '🗂️', desc: 'Manages patient check-in, billing & queues' },
    { id: 'dentist', label: 'Dentist', icon: '🦷', desc: 'Views patients, adds procedures & bills' },
    { id: 'admin', label: 'Administrator', icon: '🛡️', desc: 'Full system access & user management' },
    { id: 'maintainer', label: 'Maintainer', icon: '🛠️', desc: 'System maintenance and updates' },
];

// ─── Tiny reusable components ────────────────────────────────────────────────
const Pill = ({ children, colour }) => (
    <span style={{
        display: 'inline-flex', alignItems: 'center', gap: '5px',
        padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700',
        background: colour === 'green' ? 'rgba(16,185,129,0.12)' :
            colour === 'blue' ? 'rgba(34,211,238,0.12)' :
                colour === 'amber' ? 'rgba(245,158,11,0.12)' :
                    'rgba(139,92,246,0.12)',
        color: colour === 'green' ? '#34d399' :
            colour === 'blue' ? '#22d3ee' :
                colour === 'amber' ? '#fbbf24' :
                    '#a78bfa',
        border: `1px solid ${colour === 'green' ? 'rgba(16,185,129,0.25)' :
            colour === 'blue' ? 'rgba(34,211,238,0.25)' :
                colour === 'amber' ? 'rgba(245,158,11,0.25)' :
                    'rgba(139,92,246,0.25)'}`,
    }}>{children}</span>
);

const rolePill = (role) => {
    if (role === 'receptionist') return <Pill colour="green">🗂️ Receptionist</Pill>;
    if (role === 'dentist') return <Pill colour="blue">🦷 Dentist</Pill>;
    if (role === 'admin') return <Pill colour="amber">🛡️ Administrator</Pill>;
    if (role === 'maintainer') return <Pill colour="purple">🛠️ Maintainer</Pill>;
    return <Pill colour="purple">{role}</Pill>;
};

// ─── Dentist UI Constants for the Modal ──────────────────────────────────────
const upperTeeth = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const lowerTeeth = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

const conditionSchema = {
    HEALTHY: { label: 'Healthy', color: '#10b981', symbol: '✓' },
    CARIES: { label: 'Caries (Decay)', color: '#ef4444', symbol: '●' },
    MISSING: { label: 'Missing', color: '#64748b', symbol: '✕' },
    RCT: { label: 'Root Canal (RCT)', color: '#3b82f6', symbol: '▲' }
};

const toothBoxStyle = (condition) => {
    const target = conditionSchema[condition || 'HEALTHY'];
    const isHealthy = condition === 'HEALTHY' || !condition;
    return {
        height: '75px', 
        minWidth: '40px',
        background: isHealthy ? 'rgba(2, 8, 23, 0.6)' : `${target.color}15`, 
        border: `1px solid ${isHealthy ? 'rgba(51, 65, 85, 0.6)' : target.color}`, 
        borderRadius: '8px', 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        gap: '4px',
        padding: '6px', 
        cursor: 'default',
        boxShadow: isHealthy ? 'inset 0 1px 3px rgba(0,0,0,0.3)' : `0 0 12px ${target.color}25, inset 0 1px 3px ${target.color}40`,
        userSelect: 'none'
    };
};

const clinicalInputStyle = {
    width: '100%', 
    minHeight: '80px', 
    padding: '14px', 
    borderRadius: '12px', 
    background: 'rgba(2, 8, 23, 0.6)', 
    border: '1px solid rgba(51, 65, 85, 0.8)', 
    fontSize: '13px', 
    lineHeight: '1.5',
    color: '#cbd5e1', 
    boxSizing: 'border-box', 
    fontFamily: '"Inter", sans-serif',
    boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.3)',
    whiteSpace: 'pre-wrap'
};

const sectionHeadingStyle = {
    color: '#e2e8f0',
    fontSize: '14px',
    fontWeight: '700',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    marginBottom: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
};

const labelStyle = {
    color: '#64748b',
    fontSize: '11px',
    fontWeight: '600',
    marginBottom: '8px',
    display: 'block',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
};

// ─── Patient File Modal ──────────────────────────────────────────────────────
const PatientModal = ({ patient, onClose }) => {
    if (!patient) return null;

    // Parse the dentist notes JSON payload safely
    let clinicalNotes = {};
    try {
        clinicalNotes = JSON.parse(patient.dentist_notes || '{}');
    } catch (e) {
        // Fallback if notes exist but aren't pure JSON (e.g. legacy plain text)
        clinicalNotes = { formulatedDiagnoses: patient.dentist_notes || '' };
    }

    // Parse the tooth Odontogram data safely
    let toothData = {};
    try {
        toothData = JSON.parse(patient.tooth_data || '{}');
    } catch (e) {}

    const Field = ({ icon, label, value }) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ fontSize: '10px', color: '#475569', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span>{icon}</span>{label}
            </div>
            <div style={{ fontSize: '14px', color: '#e2e8f0', fontWeight: '500', padding: '9px 13px', background: 'rgba(2,8,23,0.5)', border: '1px solid rgba(51,65,85,0.5)', borderRadius: '8px', minHeight: '38px', display: 'flex', alignItems: 'center' }}>
                {value || <span style={{ color: '#334155', fontStyle: 'italic' }}>Not recorded</span>}
            </div>
        </div>
    );

    return (
        <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', backdropFilter: 'blur(10px)' }}>
            <div onClick={e => e.stopPropagation()} style={{ background: 'linear-gradient(160deg, #0a1226 0%, #0d1832 100%)', border: '1px solid rgba(45,212,191,0.2)', borderRadius: '20px', padding: '0', width: '100%', maxWidth: '1000px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 32px 80px rgba(0,0,0,0.7)', scrollbarWidth: 'thin', scrollbarColor: '#0f4a3c transparent' }}>

                {/* Modal top bar */}
                <div style={{ padding: '24px 28px 20px', borderBottom: '1px solid rgba(51,65,85,0.4)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'sticky', top: 0, background: 'linear-gradient(160deg, #0a1226 0%, #0d1832 100%)', zIndex: 10, borderRadius: '20px 20px 0 0' }}>
                    <div>
                        <div style={{ fontSize: '10px', color: '#2dd4bf', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ width: '6px', height: '6px', background: '#2dd4bf', borderRadius: '50%', display: 'inline-block' }}></span> READ-ONLY · CLINICAL RECORD
                        </div>
                        <h2 style={{ margin: 0, color: '#f1f5f9', fontSize: '24px', fontWeight: '800' }}>{patient.first_name} {patient.last_name}</h2>
                        <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontFamily: 'monospace', fontSize: '12px', background: 'rgba(45,212,191,0.1)', color: '#5eead4', padding: '3px 10px', borderRadius: '6px', border: '1px solid rgba(45,212,191,0.2)' }}>{patient.unique_code || 'No Code'}</span>
                            <span style={{ fontSize: '11px', color: patient.status === 'Completed' ? '#34d399' : patient.status === 'Waiting' ? '#fbbf24' : '#94a3b8', background: patient.status === 'Completed' ? 'rgba(16,185,129,0.1)' : patient.status === 'Waiting' ? 'rgba(245,158,11,0.1)' : 'rgba(51,65,85,0.3)', padding: '3px 10px', borderRadius: '6px', fontWeight: '600' }}>● {patient.status || 'Unknown'}</span>
                        </div>
                    </div>
                    <button onClick={onClose} style={{ background: 'rgba(51,65,85,0.5)', border: '1px solid rgba(71,85,105,0.5)', color: '#94a3b8', width: '36px', height: '36px', borderRadius: '9px', cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s' }}
                        onMouseOver={e => { e.currentTarget.style.background = 'rgba(71,85,105,0.7)'; e.currentTarget.style.color = '#f1f5f9'; }}
                        onMouseOut={e => { e.currentTarget.style.background = 'rgba(51,65,85,0.5)'; e.currentTarget.style.color = '#94a3b8'; }}>✕</button>
                </div>

                {/* Modal body */}
                <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>

                    {/* Section: Receptionist Info Matrix */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', background: 'rgba(30,58,95,0.1)', padding: '20px', borderRadius: '16px', border: '1px solid rgba(51,65,85,0.4)' }}>
                        <Field icon="🎂" label="Age & Sex" value={`${patient.age ? patient.age + ' years' : 'N/A'} · ${patient.sex || 'N/A'}`} />
                        <Field icon="📞" label="Contact" value={patient.contact} />
                        <Field icon="🆘" label="Emergency Contact" value={patient.emergency_contact ? `${patient.emergency_contact} (${patient.relationship || 'Related'})` : null} />
                        <Field icon="📋" label="Visit Purpose" value={patient.visit_purpose} />
                    </div>

                    <div style={{ height: '1px', background: 'linear-gradient(90deg, transparent, rgba(51,65,85,0.8), transparent)' }}></div>

                    {/* =========================================================================
                        DENTIST CLONED READ-ONLY WORKSPACE
                        ========================================================================= */}
                    
                    {/* PHASE 1 */}
                    <div style={{ background: 'rgba(10, 18, 38, 0.75)', padding: '24px', borderRadius: '20px', border: '1px solid rgba(51, 65, 85, 0.6)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
                        <div style={sectionHeadingStyle}>
                            <div style={{ width: '3px', height: '16px', background: 'linear-gradient(180deg, #2dd4bf, #0f766e)', borderRadius: '2px' }}></div>
                            Step 1 & 2: Subjective Anamnesis
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                            <div>
                                <label style={labelStyle}>Chief Complaint (CC)</label>
                                <div style={clinicalInputStyle}>{clinicalNotes.chiefComplaint || 'No history recorded.'}</div>
                            </div>
                            <div>
                                <label style={labelStyle}>History of Present Illness (HPI)</label>
                                <div style={clinicalInputStyle}>{clinicalNotes.historyPresentIllness || 'No history recorded.'}</div>
                            </div>
                        </div>
                    </div>

                    {/* PHASE 2 */}
                    <div style={{ background: 'rgba(10, 18, 38, 0.75)', padding: '24px', borderRadius: '20px', border: '1px solid rgba(51, 65, 85, 0.6)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
                        <div style={sectionHeadingStyle}>
                            <div style={{ width: '3px', height: '16px', background: 'linear-gradient(180deg, #8b5cf6, #6d28d9)', borderRadius: '2px' }}></div>
                            Step 3 & 4: Medical & Dental History
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                            <div>
                                <label style={labelStyle}>Medical History (MH)</label>
                                <div style={clinicalInputStyle}>{clinicalNotes.medicalHistory || 'No history recorded.'}</div>
                            </div>
                            <div>
                                <label style={labelStyle}>Past Dental History (PDH)</label>
                                <div style={clinicalInputStyle}>{clinicalNotes.pastDentalHistory || 'No history recorded.'}</div>
                            </div>
                        </div>
                    </div>

                    {/* PHASE 3 */}
                    <div style={{ background: 'rgba(10, 18, 38, 0.75)', padding: '24px', borderRadius: '20px', border: '1px solid rgba(51, 65, 85, 0.6)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
                        <div style={sectionHeadingStyle}>
                            <div style={{ width: '3px', height: '16px', background: 'linear-gradient(180deg, #ec4899, #be185d)', borderRadius: '2px' }}></div>
                            Step 5 & 6: Objective Examination
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                            <div>
                                <label style={labelStyle}>Extraoral Exam (EOE)</label>
                                <div style={{ ...clinicalInputStyle, minHeight: '60px' }}>{clinicalNotes.extraoralExam || 'Not recorded.'}</div>
                            </div>
                            <div>
                                <label style={labelStyle}>Intraoral Soft Tissue</label>
                                <div style={{ ...clinicalInputStyle, minHeight: '60px' }}>{clinicalNotes.intraoralSoftTissue || 'Not recorded.'}</div>
                            </div>
                            <div>
                                <label style={labelStyle}>Periodontal Status</label>
                                <div style={{ ...clinicalInputStyle, minHeight: '60px' }}>{clinicalNotes.intraoralPeriodontal || 'Not recorded.'}</div>
                            </div>
                        </div>
                    </div>

                    {/* ODONTOGRAM */}
                    <div style={{ background: 'rgba(10, 18, 38, 0.75)', padding: '24px', borderRadius: '20px', border: '1px solid rgba(51, 65, 85, 0.6)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)', overflowX: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
                            <div style={sectionHeadingStyle}>
                                <div style={{ width: '3px', height: '16px', background: 'linear-gradient(180deg, #06b6d4, #0369a1)', borderRadius: '2px' }}></div>
                                FDI Notation Odontogram
                            </div>
                            <div style={{ display: 'flex', gap: '12px', background: 'rgba(2,8,23,0.5)', padding: '8px 16px', borderRadius: '10px', border: '1px solid rgba(51,65,85,0.5)' }}>
                                {Object.values(conditionSchema).map((cond, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#cbd5e1', fontWeight: '500' }}>
                                        <span style={{ color: cond.color, fontSize: '14px' }}>{cond.symbol}</span> {cond.label.split(' ')[0]}
                                    </div>
                                ))}
                            </div>
                        </div>
                        
                        {/* Upper Maxillary Arch */}
                        <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', textAlign: 'center' }}>Maxillary Arch (Upper)</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(16, minmax(40px, 1fr))', gap: '8px', margin: '12px 0 24px 0' }}>
                            {upperTeeth.map((num) => {
                                const status = toothData[num] || 'HEALTHY';
                                const cond = conditionSchema[status];
                                return (
                                    <div key={num} style={toothBoxStyle(status)}>
                                        <span style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8' }}>{num}</span>
                                        <span style={{ fontSize: '18px', color: cond.color, fontWeight: '900', textShadow: status !== 'HEALTHY' ? `0 0 8px ${cond.color}80` : 'none' }}>{cond.symbol}</span>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Lower Mandibular Arch */}
                        <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', textAlign: 'center' }}>Mandibular Arch (Lower)</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(16, minmax(40px, 1fr))', gap: '8px', margin: '12px 0 12px 0' }}>
                            {lowerTeeth.map((num) => {
                                const status = toothData[num] || 'HEALTHY';
                                const cond = conditionSchema[status];
                                return (
                                    <div key={num} style={toothBoxStyle(status)}>
                                        <span style={{ fontSize: '18px', color: cond.color, fontWeight: '900', textShadow: status !== 'HEALTHY' ? `0 0 8px ${cond.color}80` : 'none' }}>{cond.symbol}</span>
                                        <span style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8' }}>{num}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* PHASE 4 */}
                    <div style={{ background: 'rgba(10, 18, 38, 0.75)', padding: '24px', borderRadius: '20px', border: '1px solid rgba(51, 65, 85, 0.6)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
                        <div style={sectionHeadingStyle}>
                            <div style={{ width: '3px', height: '16px', background: 'linear-gradient(180deg, #f59e0b, #b45309)', borderRadius: '2px' }}></div>
                            Step 7, 8 & 9: Diagnostics & Planning
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div>
                                <label style={labelStyle}>Diagnostic Aids & Radiographs</label>
                                <div style={{ ...clinicalInputStyle, minHeight: '60px' }}>{clinicalNotes.diagnosticAids || 'Not recorded.'}</div>
                            </div>
                            <div>
                                <label style={labelStyle}>Formulated Diagnoses</label>
                                <div style={{ ...clinicalInputStyle, minHeight: '60px' }}>{clinicalNotes.formulatedDiagnoses || 'Not recorded.'}</div>
                            </div>
                            <div>
                                <label style={labelStyle}>Phased Treatment Plan</label>
                                <div style={{ ...clinicalInputStyle, minHeight: '100px' }}>{clinicalNotes.phasedTreatmentPlan || 'Not recorded.'}</div>
                            </div>
                        </div>
                    </div>

                    {/* Lock Notice */}
                    <div style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '10px', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '18px' }}>🔒</span>
                        <div style={{ fontSize: '12px', color: '#92400e', fontWeight: '500', lineHeight: '1.5' }}>
                            <strong>Clinical File is Locked.</strong> This view is an exact read-only replica of the dentist's workspace. Edits can only be performed by the assigned medical officer.
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

// ─── Main page ───────────────────────────────────────────────────────────────
const AdminManagementPage = ({ username, onLogout }) => {
    const [windowWidth, setWindowWidth] = useState(window.innerWidth);
    const [activeTab, setActiveTab] = useState('users');     // 'users' | 'patients'

    // ── User management state
    const [users, setUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [usersError, setUsersError] = useState(null);
    const [selectedRole, setSelectedRole] = useState('receptionist');
    const [newUsername, setNewUsername] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [successMsg, setSuccessMsg] = useState('');
    const [formError, setFormError] = useState('');
    const [deleteConfirm, setDeleteConfirm] = useState(null); // user id pending delete

    // ── Patient file state
    const [patients, setPatients] = useState([]);
    const [loadingPatients, setLoadingPatients] = useState(false);
    const [patientsError, setPatientsError] = useState(null);
    const [patientSearch, setPatientSearch] = useState('');
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [messagingPatient, setMessagingPatient] = useState(null);
    const [showMessageAll, setShowMessageAll] = useState(false);

    const isMobile = windowWidth <= 768;

    useEffect(() => {
        const onResize = () => setWindowWidth(window.innerWidth);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    // ── Fetch users
    const fetchUsers = useCallback(async () => {
        setLoadingUsers(true); setUsersError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/manage_users.php?action=GET_USERS`, { mode: 'cors' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setUsers(data.success ? (data.users || []) : []);
            if (!data.success) setUsersError(data.message || 'Failed to load users.');
        } catch (e) { setUsersError(`Could not reach server. ${e.message}`); }
        finally { setLoadingUsers(false); }
    }, []);

    // ── Fetch patients
    const fetchPatients = useCallback(async () => {
        setLoadingPatients(true); setPatientsError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/manage_users.php?action=GET_PATIENTS`, { mode: 'cors' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setPatients(data.success ? (data.patients || []) : []);
            if (!data.success) setPatientsError(data.message || 'Failed to load patients.');
        } catch (e) { setPatientsError(`Could not reach server. ${e.message}`); }
        finally { setLoadingPatients(false); }
    }, []);

    useEffect(() => { fetchUsers(); }, [fetchUsers]);
    useEffect(() => { if (activeTab === 'patients') fetchPatients(); }, [activeTab, fetchPatients]);

    // ── Add user
    const handleAddUser = async (e) => {
        e.preventDefault();
        if (!newUsername.trim() || !newPassword.trim()) { setFormError('Both fields are required.'); return; }
        if (newPassword.length < 6) { setFormError('Password must be at least 6 characters.'); return; }
        setSubmitting(true); setFormError(''); setSuccessMsg('');
        try {
            const res = await fetch(`${API_BASE_URL}/manage_users.php`, {
                method: 'POST', mode: 'cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'ADD_USER', username: newUsername.trim(), password: newPassword, role: selectedRole }),
            });
            const data = await res.json();
            if (data.success) {
                setSuccessMsg(`✓ ${newUsername.trim()} added as ${selectedRole}.`);
                setNewUsername(''); setNewPassword('');
                fetchUsers();
                setTimeout(() => setSuccessMsg(''), 4000);
            } else { setFormError(data.message || 'Failed to create user.'); }
        } catch (e) { setFormError(`Server unreachable. ${e.message}`); }
        finally { setSubmitting(false); }
    };

    // ── Delete user
    const handleDeleteUser = async (id) => {
        try {
            const res = await fetch(`${API_BASE_URL}/manage_users.php`, {
                method: 'POST', mode: 'cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'DELETE_USER', userId: id }),
            });
            const data = await res.json();
            if (data.success) { fetchUsers(); setDeleteConfirm(null); }
            else alert(data.message || 'Delete failed.');
        } catch (e) { alert(`Server unreachable. ${e.message}`); }
    };

    // ── Filtered patients
    const filteredPatients = patients.filter(p => {
        const q = patientSearch.toLowerCase();
        return (
            (p.first_name || '').toLowerCase().includes(q) ||
            (p.last_name || '').toLowerCase().includes(q) ||
            (p.unique_code || '').toLowerCase().includes(q) ||
            (p.contact || '').toLowerCase().includes(q)
        );
    });

    // ────────────────────────────────────────────────────────────────────────
    // Render
    // ────────────────────────────────────────────────────────────────────────
    return (
        <div style={{ background: 'linear-gradient(135deg, #020818 0%, #040d1f 50%, #060c1a 100%)', minHeight: '100vh', fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', padding: isMobile ? '14px' : '28px 36px', boxSizing: 'border-box' }}>

            <style>{`
                html, body {
                    margin: 0 !important;
                    padding: 0 !important;
                    width: 100% !important;
                    height: 100% !important;
                }
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
                * { box-sizing: border-box; }
                input::placeholder, textarea::placeholder { color: #334155; }
                input[type=password]::-ms-reveal { display: none; }
                ::-webkit-scrollbar { width: 5px; height: 5px; }
                ::-webkit-scrollbar-track { background: transparent; }
                ::-webkit-scrollbar-thumb { background: #1e3a5f; border-radius: 4px; }
                .mgmt-tab { transition: all 0.2s; }
                .mgmt-tab:hover { background: rgba(45,212,191,0.1) !important; color: #5eead4 !important; }
                .role-card { transition: all 0.2s; cursor: pointer; }
                .role-card:hover { border-color: rgba(45,212,191,0.5) !important; transform: translateY(-1px); }
                .patient-row { transition: all 0.18s; cursor: pointer; }
                .patient-row:hover { background: rgba(45,212,191,0.06) !important; }
                .patient-row:hover .pname { color: #93c5fd !important; }
                .user-row:hover { background: rgba(30,58,95,0.4) !important; }
                .del-btn:hover { background: rgba(239,68,68,0.2) !important; border-color: rgba(239,68,68,0.5) !important; color: #fca5a5 !important; }
                .icon-btn:hover { background: rgba(45,212,191,0.2) !important; }
                .logout-btn:hover { background: rgba(239,68,68,0.15) !important; border-color: rgba(239,68,68,0.4) !important; color: #fca5a5 !important; }
                .submit-btn:hover:not(:disabled) { opacity: 0.85; transform: translateY(-1px); }
                .submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }
                .close-x:hover { background: rgba(71,85,105,0.7) !important; color: #f1f5f9 !important; }
                @media (max-width: 768px) {
                    .two-col { flex-direction: column !important; }
                    .patient-grid { grid-template-columns: 1fr !important; }
                }
            `}</style>

            {/* Patient file modal */}
            <PatientModal patient={selectedPatient} onClose={() => setSelectedPatient(null)} />

            {messagingPatient && (
                <MessagePatientModal
                    patient={messagingPatient}
                    sender={{ username, role: 'admin' }}
                    onClose={() => setMessagingPatient(null)}
                />
            )}

            {showMessageAll && (
                <MessageAllModal
                    recipients={filteredPatients.map(p => ({
                        name: `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Patient',
                        phone: p.contact || '',
                        patientCode: p.unique_code || '',
                    }))}
                    sender={{ username, role: 'admin' }}
                    onClose={() => setShowMessageAll(false)}
                />
            )}

            {/* Delete confirmation modal */}
            {deleteConfirm && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', backdropFilter: 'blur(8px)' }}>
                    <div style={{ background: '#0a1226', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '16px', padding: '32px', maxWidth: '380px', width: '100%', textAlign: 'center', boxShadow: '0 24px 60px rgba(0,0,0,0.7)' }}>
                        <div style={{ fontSize: '40px', marginBottom: '16px' }}>⚠️</div>
                        <h3 style={{ color: '#f1f5f9', margin: '0 0 10px', fontSize: '17px' }}>Remove this user?</h3>
                        <p style={{ color: '#64748b', fontSize: '13px', margin: '0 0 24px', lineHeight: '1.5' }}>This action cannot be undone. The user will immediately lose access to the system.</p>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button onClick={() => setDeleteConfirm(null)} style={{ flex: 1, padding: '11px', background: 'rgba(51,65,85,0.6)', border: '1px solid rgba(71,85,105,0.5)', color: '#94a3b8', borderRadius: '9px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '14px', fontWeight: '500', transition: 'all 0.2s' }}>Cancel</button>
                            <button onClick={() => handleDeleteUser(deleteConfirm)} style={{ flex: 1, padding: '11px', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', color: '#f87171', borderRadius: '9px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '14px', fontWeight: '700', transition: 'all 0.2s' }}>Yes, Remove</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Header ─────────────────────────────────────────────────────── */}
            <header style={{ background: 'rgba(10,20,45,0.85)', backdropFilter: 'blur(20px)', border: '1px solid rgba(45,212,191,0.15)', padding: '16px 24px', borderRadius: '16px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '38px', height: '38px', borderRadius: '11px', background: 'linear-gradient(135deg, #0d9488, #0f766e)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '19px', boxShadow: '0 4px 12px rgba(13,148,136,0.4)', flexShrink: 0 }}>🛡️</div>
                    <div>
                        <div style={{ color: '#f1f5f9', fontWeight: '700', fontSize: '15px', letterSpacing: '0.01em' }}>System Management</div>
                        <div style={{ color: '#475569', fontSize: '11px', marginTop: '1px' }}>Administrator Portal · {username}</div>
                    </div>
                </div>
                <button className="logout-btn" onClick={onLogout} style={{ background: 'rgba(239,68,68,0.08)', color: '#f87171', padding: '9px 18px', border: '1px solid rgba(239,68,68,0.22)', borderRadius: '9px', cursor: 'pointer', fontWeight: '600', fontSize: '13px', fontFamily: 'inherit', transition: 'all 0.2s' }}>Sign Out</button>
            </header>

            {/* ── Tab bar ────────────────────────────────────────────────────── */}
            <div style={{ display: 'flex', gap: '6px', marginBottom: '24px', background: 'rgba(10,18,38,0.8)', border: '1px solid rgba(51,65,85,0.5)', borderRadius: '13px', padding: '6px', width: 'fit-content' }}>
                {[{ id: 'users', icon: '👥', label: 'Manage Users' }, { id: 'patients', icon: '🗃️', label: 'Patient Files' }].map(tab => (
                    <button key={tab.id} className="mgmt-tab" onClick={() => setActiveTab(tab.id)} style={{ padding: isMobile ? '9px 14px' : '10px 22px', borderRadius: '9px', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: '600', fontSize: isMobile ? '12px' : '13px', display: 'flex', alignItems: 'center', gap: '7px', transition: 'all 0.2s', background: activeTab === tab.id ? 'linear-gradient(135deg, #0f766e, #0d9488)' : 'transparent', color: activeTab === tab.id ? '#fff' : '#475569', boxShadow: activeTab === tab.id ? '0 4px 14px rgba(13,148,136,0.35)' : 'none' }}>
                        <span>{tab.icon}</span>{tab.label}
                    </button>
                ))}
            </div>

            {/* ════════════════════════════════════════════════════════════════
                TAB 1 — USER MANAGEMENT
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === 'users' && (
                <div className="two-col" style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>

                    {/* ── Left: Add user form ──────────────────────────────── */}
                    <div style={{ flex: '1 1 360px', background: 'rgba(10,18,38,0.92)', border: '1px solid rgba(51,65,85,0.6)', borderRadius: '20px', padding: isMobile ? '22px 18px' : '30px 28px', boxShadow: '0 8px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.03)' }}>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '26px' }}>
                            <div style={{ width: '3px', height: '18px', borderRadius: '2px', background: 'linear-gradient(180deg, #0d9488, #0f766e)' }} />
                            <h3 style={{ margin: 0, color: '#e2e8f0', fontSize: '14px', fontWeight: '700', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Add New User</h3>
                        </div>

                        {/* Role selector cards */}
                        <div style={{ marginBottom: '22px' }}>
                            <div style={{ fontSize: '10px', color: '#475569', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '12px' }}>Select Role</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {ROLES.map(r => (
                                    <div key={r.id} className="role-card" onClick={() => setSelectedRole(r.id)} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '12px', border: `2px solid ${selectedRole === r.id ? (r.id === 'receptionist' ? 'rgba(16,185,129,0.6)' : r.id === 'dentist' ? 'rgba(34,211,238,0.6)' : 'rgba(13,148,136,0.6)') : 'rgba(51,65,85,0.5)'}`, background: selectedRole === r.id ? (r.id === 'receptionist' ? 'rgba(16,185,129,0.07)' : r.id === 'dentist' ? 'rgba(34,211,238,0.07)' : 'rgba(13,148,136,0.07)') : 'rgba(2,8,23,0.4)' }}>
                                        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: selectedRole === r.id ? (r.id === 'receptionist' ? 'rgba(16,185,129,0.15)' : r.id === 'dentist' ? 'rgba(34,211,238,0.15)' : 'rgba(13,148,136,0.15)') : 'rgba(30,41,59,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0, border: `1px solid ${selectedRole === r.id ? 'rgba(255,255,255,0.1)' : 'rgba(51,65,85,0.4)'}` }}>{r.icon}</div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ color: selectedRole === r.id ? '#f1f5f9' : '#94a3b8', fontWeight: '700', fontSize: '14px' }}>{r.label}</div>
                                            <div style={{ color: '#475569', fontSize: '11px', marginTop: '2px', lineHeight: '1.4' }}>{r.desc}</div>
                                        </div>
                                        <div style={{ width: '18px', height: '18px', borderRadius: '50%', border: `2px solid ${selectedRole === r.id ? (r.id === 'receptionist' ? '#10b981' : r.id === 'dentist' ? '#22d3ee' : '#0d9488') : '#334155'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            {selectedRole === r.id && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: r.id === 'receptionist' ? '#10b981' : r.id === 'dentist' ? '#22d3ee' : '#0d9488' }} />}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Username & password fields */}
                        <form onSubmit={handleAddUser} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={{ fontSize: '10px', color: '#475569', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>👤 Username</label>
                                <input value={newUsername} onChange={e => { setNewUsername(e.target.value); setFormError(''); }} placeholder="e.g. dr.mensah" style={{ width: '100%', padding: '11px 14px', background: 'rgba(2,8,23,0.7)', border: '1px solid rgba(51,65,85,0.8)', borderRadius: '10px', color: '#f1f5f9', fontSize: '14px', fontFamily: 'inherit', outline: 'none', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.3)', transition: 'border-color 0.2s, box-shadow 0.2s' }}
                                    onFocus={e => { e.target.style.borderColor = 'rgba(13,148,136,0.6)'; e.target.style.boxShadow = '0 0 0 3px rgba(13,148,136,0.12)'; }}
                                    onBlur={e => { e.target.style.borderColor = 'rgba(51,65,85,0.8)'; e.target.style.boxShadow = 'inset 0 1px 3px rgba(0,0,0,0.3)'; }} />
                            </div>
                            <div>
                                <label style={{ fontSize: '10px', color: '#475569', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>🔑 Password</label>
                                <div style={{ position: 'relative' }}>
                                    <input type={showPassword ? 'text' : 'password'} value={newPassword} onChange={e => { setNewPassword(e.target.value); setFormError(''); }} placeholder="Minimum 6 characters" style={{ width: '100%', padding: '11px 44px 11px 14px', background: 'rgba(2,8,23,0.7)', border: '1px solid rgba(51,65,85,0.8)', borderRadius: '10px', color: '#f1f5f9', fontSize: '14px', fontFamily: 'inherit', outline: 'none', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.3)', transition: 'border-color 0.2s, box-shadow 0.2s' }}
                                        onFocus={e => { e.target.style.borderColor = 'rgba(45,212,191,0.6)'; e.target.style.boxShadow = '0 0 0 3px rgba(45,212,191,0.12)'; }}
                                        onBlur={e => { e.target.style.borderColor = 'rgba(51,65,85,0.8)'; e.target.style.boxShadow = 'inset 0 1px 3px rgba(0,0,0,0.3)'; }} />
                                    <button type="button" onClick={() => setShowPassword(v => !v)} className="icon-btn" style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '15px', padding: '4px 6px', borderRadius: '6px', transition: 'all 0.2s', display: 'flex', alignItems: 'center' }}>{showPassword ? '🙈' : '👁️'}</button>
                                </div>
                            </div>

                            {formError && <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '9px', padding: '10px 14px', color: '#fca5a5', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}><span>⚠️</span>{formError}</div>}
                            {successMsg && <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '9px', padding: '10px 14px', color: '#34d399', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}><span>✓</span>{successMsg}</div>}

                            <button type="submit" disabled={submitting} className="submit-btn" style={{ padding: '13px', background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)', color: '#fff', border: '1px solid rgba(13,148,136,0.4)', borderRadius: '10px', cursor: 'pointer', fontFamily: 'inherit', fontWeight: '700', fontSize: '14px', letterSpacing: '0.03em', boxShadow: '0 4px 16px rgba(13,148,136,0.3)', transition: 'all 0.2s' }}>
                                {submitting ? '⏳ Creating...' : `➕ Create ${ROLES.find(r => r.id === selectedRole)?.label}`}
                            </button>
                        </form>
                    </div>

                    {/* ── Right: Users list ────────────────────────────────── */}
                    <div style={{ flex: '2 1 480px', background: 'rgba(10,18,38,0.92)', border: '1px solid rgba(51,65,85,0.6)', borderRadius: '20px', padding: isMobile ? '22px 18px' : '30px 28px', boxShadow: '0 8px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.03)' }}>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ width: '3px', height: '18px', borderRadius: '2px', background: 'linear-gradient(180deg, #22d3ee, #0e7490)' }} />
                                <h3 style={{ margin: 0, color: '#e2e8f0', fontSize: '14px', fontWeight: '700', letterSpacing: '0.04em', textTransform: 'uppercase' }}>System Users</h3>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ background: 'rgba(34,211,238,0.12)', color: '#22d3ee', fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', border: '1px solid rgba(34,211,238,0.25)' }}>{users.length} users</span>
                                <button onClick={fetchUsers} className="icon-btn" title="Refresh" style={{ background: 'rgba(30,41,59,0.6)', border: '1px solid rgba(51,65,85,0.6)', color: '#64748b', width: '32px', height: '32px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', transition: 'all 0.2s' }}>↺</button>
                            </div>
                        </div>

                        {loadingUsers ? (
                            <div style={{ textAlign: 'center', padding: '40px', color: '#334155', fontSize: '13px' }}>
                                <div style={{ fontSize: '28px', marginBottom: '12px', opacity: 0.4 }}>⏳</div>Loading users...
                            </div>
                        ) : usersError ? (
                            <div style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '12px', padding: '20px', textAlign: 'center', color: '#fca5a5', fontSize: '13px' }}>
                                <div style={{ fontSize: '24px', marginBottom: '10px' }}>⚠️</div>{usersError}
                            </div>
                        ) : users.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '48px 20px', color: '#334155' }}>
                                <div style={{ fontSize: '36px', marginBottom: '12px', opacity: 0.3 }}>👥</div>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#475569', marginBottom: '6px' }}>No users found</div>
                                <div style={{ fontSize: '12px' }}>Add the first user using the form.</div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {users.map((u, i) => (
                                    <div key={u.id || i} className="user-row" style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '12px', background: 'rgba(2,8,23,0.4)', border: '1px solid rgba(51,65,85,0.4)', transition: 'all 0.18s' }}>
                                        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: u.role === 'receptionist' ? 'rgba(16,185,129,0.12)' : u.role === 'dentist' ? 'rgba(34,211,238,0.12)' : u.role === 'maintainer' ? 'rgba(139,92,246,0.12)' : 'rgba(124,58,237,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>
                                            {u.role === 'receptionist' ? '🗂️' : u.role === 'dentist' ? '🦷' : u.role === 'maintainer' ? '🛠️' : '🛡️'}
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ color: '#e2e8f0', fontWeight: '600', fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.username}</div>
                                            <div style={{ marginTop: '4px' }}>{rolePill(u.role)}</div>
                                        </div>
                                        {u.created_at && <div style={{ fontSize: '11px', color: '#334155', whiteSpace: 'nowrap', flexShrink: 0 }}>{new Date(u.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</div>}
                                        {u.username !== username && (
                                            <button className="del-btn" onClick={() => setDeleteConfirm(u.id)} title="Remove user" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', width: '32px', height: '32px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', flexShrink: 0, transition: 'all 0.2s' }}>✕</button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ════════════════════════════════════════════════════════════════
                TAB 2 — PATIENT FILES
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === 'patients' && (
                <div style={{ background: 'rgba(10,18,38,0.92)', border: '1px solid rgba(51,65,85,0.6)', borderRadius: '20px', padding: isMobile ? '22px 18px' : '30px 28px', boxShadow: '0 8px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.03)' }}>

                    {/* Header row */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px', flexWrap: 'wrap', gap: '14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ width: '3px', height: '18px', borderRadius: '2px', background: 'linear-gradient(180deg, #10b981, #059669)' }} />
                            <h3 style={{ margin: 0, color: '#e2e8f0', fontSize: '14px', fontWeight: '700', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Patient Records</h3>
                            {!loadingPatients && <span style={{ background: 'rgba(16,185,129,0.12)', color: '#34d399', fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', border: '1px solid rgba(16,185,129,0.25)' }}>{patients.length} on file</span>}
                        </div>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            {/* Message All */}
                            {filteredPatients.length > 0 && (
                                <button
                                    type="button"
                                    title="Message all patients currently shown"
                                    onClick={() => setShowMessageAll(true)}
                                    style={{ background: 'rgba(34,211,238,0.1)', border: '1px solid rgba(34,211,238,0.3)', color: '#22d3ee', fontSize: '11px', fontWeight: '700', padding: '8px 14px', borderRadius: '9px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'inherit', transition: 'all 0.2s', flexShrink: 0, whiteSpace: 'nowrap' }}
                                >📣 Message All</button>
                            )}
                            {/* Search */}
                            <div style={{ position: 'relative' }}>
                                <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#334155', fontSize: '14px', pointerEvents: 'none' }}>🔍</span>
                                <input value={patientSearch} onChange={e => setPatientSearch(e.target.value)} placeholder="Search name, ID or contact…" style={{ padding: '9px 14px 9px 36px', background: 'rgba(2,8,23,0.7)', border: '1px solid rgba(51,65,85,0.7)', borderRadius: '10px', color: '#f1f5f9', fontSize: '13px', fontFamily: 'inherit', outline: 'none', width: isMobile ? '100%' : '240px', transition: 'border-color 0.2s, box-shadow 0.2s' }}
                                    onFocus={e => { e.target.style.borderColor = 'rgba(16,185,129,0.5)'; e.target.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.1)'; }}
                                    onBlur={e => { e.target.style.borderColor = 'rgba(51,65,85,0.7)'; e.target.style.boxShadow = 'none'; }} />
                            </div>
                            <button onClick={fetchPatients} className="icon-btn" title="Refresh" style={{ background: 'rgba(30,41,59,0.6)', border: '1px solid rgba(51,65,85,0.6)', color: '#64748b', width: '36px', height: '36px', borderRadius: '9px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '15px', flexShrink: 0, transition: 'all 0.2s' }}>↺</button>
                        </div>
                    </div>

                    {/* Read-only notice */}
                    <div style={{ background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.18)', borderRadius: '10px', padding: '11px 16px', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                        <span style={{ fontSize: '15px' }}>🔒</span>
                        <span style={{ fontSize: '12px', color: '#78350f', fontWeight: '500' }}>Patient files are read-only. Click any row to view a patient's full record.</span>
                    </div>

                    {loadingPatients ? (
                        <div style={{ textAlign: 'center', padding: '60px', color: '#334155', fontSize: '13px' }}>
                            <div style={{ fontSize: '32px', marginBottom: '14px', opacity: 0.4 }}>⏳</div>Fetching patient records…
                        </div>
                    ) : patientsError ? (
                        <div style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '12px', padding: '24px', textAlign: 'center', color: '#fca5a5', fontSize: '13px' }}>
                            <div style={{ fontSize: '28px', marginBottom: '10px' }}>⚠️</div>{patientsError}
                        </div>
                    ) : filteredPatients.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#334155' }}>
                            <div style={{ fontSize: '40px', marginBottom: '14px', opacity: 0.3 }}>🗃️</div>
                            <div style={{ fontSize: '14px', fontWeight: '600', color: '#475569', marginBottom: '6px' }}>{patientSearch ? 'No matches found' : 'No patient records yet'}</div>
                            <div style={{ fontSize: '12px' }}>{patientSearch ? 'Try a different name, ID or contact number.' : 'Patient records will appear here once registered.'}</div>
                        </div>
                    ) : isMobile ? (
                        /* Mobile: card stack */
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {filteredPatients.map((p, i) => (
                                <div key={p.id || i} className="patient-row" onClick={() => setSelectedPatient(p)} style={{ background: 'rgba(2,8,23,0.5)', border: '1px solid rgba(51,65,85,0.5)', borderRadius: '13px', padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                                    <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(30,58,95,0.6)', border: '1px solid rgba(51,65,85,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0, overflow: 'hidden' }}>
                                        {p.passport_photo ? <img src={p.passport_photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '11px' }} onError={e => e.currentTarget.style.display = 'none'} /> : '👤'}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div className="pname" style={{ color: '#e2e8f0', fontWeight: '600', fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', transition: 'color 0.18s' }}>{p.first_name} {p.last_name}</div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
                                            <span style={{ fontFamily: 'monospace', fontSize: '11px', color: '#2dd4bf' }}>{p.unique_code || '—'}</span>
                                            <span style={{ fontSize: '11px', color: p.status === 'Completed' ? '#34d399' : p.status === 'Waiting' ? '#fbbf24' : '#64748b', fontWeight: '600' }}>● {p.status || 'Unknown'}</span>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        title="Send SMS to patient"
                                        onClick={(e) => { e.stopPropagation(); setMessagingPatient(p); }}
                                        style={{ background: 'rgba(45,212,191,0.1)', border: '1px solid rgba(45,212,191,0.25)', color: '#5eead4', width: '32px', height: '32px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                                    >📱</button>
                                    <span style={{ color: '#334155', fontSize: '16px' }}>›</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        /* Desktop: table */
                        <div style={{ overflowX: 'auto', borderRadius: '12px', border: '1px solid rgba(51,65,85,0.4)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: 'rgba(2,8,23,0.6)' }}>
                                        {['Patient', 'Patient ID', 'Contact', 'Sex / Age', 'Visit Type', 'Status', 'Message'].map(h => (
                                            <th key={h} style={{ textAlign: 'left', padding: '13px 16px', color: '#475569', fontSize: '11px', fontWeight: '700', letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap', borderBottom: '1px solid rgba(51,65,85,0.4)' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredPatients.map((p, i) => (
                                        <tr key={p.id || i} className="patient-row" onClick={() => setSelectedPatient(p)} style={{ borderBottom: '1px solid rgba(30,41,59,0.5)', transition: 'background 0.18s' }}>
                                            <td style={{ padding: '14px 16px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                                                    <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: 'rgba(30,58,95,0.5)', border: '1px solid rgba(51,65,85,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0, overflow: 'hidden' }}>
                                                        {p.passport_photo ? <img src={p.passport_photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }} onError={e => e.currentTarget.style.display = 'none'} /> : '👤'}
                                                    </div>
                                                    <span className="pname" style={{ color: '#e2e8f0', fontWeight: '600', fontSize: '14px', transition: 'color 0.18s' }}>{p.first_name} {p.last_name}</span>
                                                </div>
                                            </td>
                                            <td style={{ padding: '14px 16px' }}><span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#2dd4bf', background: 'rgba(45,212,191,0.08)', padding: '3px 8px', borderRadius: '5px' }}>{p.unique_code || '—'}</span></td>
                                            <td style={{ padding: '14px 16px', color: '#64748b', fontSize: '13px' }}>{p.contact || '—'}</td>
                                            <td style={{ padding: '14px 16px', color: '#94a3b8', fontSize: '13px' }}>{p.sex || '—'} {p.age ? `· ${p.age}y` : ''}</td>
                                            <td style={{ padding: '14px 16px', color: '#64748b', fontSize: '13px' }}>{p.visit_purpose || '—'}</td>
                                            <td style={{ padding: '14px 16px' }}>
                                                <span style={{ fontSize: '12px', fontWeight: '600', padding: '3px 10px', borderRadius: '20px', background: p.status === 'Completed' ? 'rgba(16,185,129,0.1)' : p.status === 'Waiting' ? 'rgba(245,158,11,0.1)' : 'rgba(51,65,85,0.3)', color: p.status === 'Completed' ? '#34d399' : p.status === 'Waiting' ? '#fbbf24' : '#64748b' }}>● {p.status || 'Unknown'}</span>
                                            </td>
                                            <td style={{ padding: '14px 16px' }}>
                                                <button
                                                    type="button"
                                                    title="Send SMS to patient"
                                                    onClick={(e) => { e.stopPropagation(); setMessagingPatient(p); }}
                                                    style={{ background: 'rgba(45,212,191,0.1)', border: '1px solid rgba(45,212,191,0.25)', color: '#5eead4', width: '32px', height: '32px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                                >📱</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AdminManagementPage;