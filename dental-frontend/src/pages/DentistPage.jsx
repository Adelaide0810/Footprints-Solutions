import React, { useState, useEffect } from 'react';
import PaymentSummaryTab from './PaymentSummaryTab';
import MessagePatientModal from './MessagePatientModal';
import API_BASE_URL from '../config'; // Imported configuration to fix network routing

// Network IP routing base address configuration constant
// Switched from https to http to prevent local SSL certification authority rejection errors in browsers

const DentistPage = ({ username = 'Doctor', onLogout, allPatients, setAllPatients }) => {
  const [patients, setPatients] = useState([]);
  const [archivePatients, setArchivePatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [messagingPatient, setMessagingPatient] = useState(null);
  // eslint-disable-next-line
  const [clinicalNotes, setClinicalNotes] = useState('');

  const [toothData, setToothData] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 992);

  // Archive UI Management States
  const [showArchive, setShowArchive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [queueSearchQuery, setQueueSearchQuery] = useState(''); // Added for Attendance feed search
  const [viewingHistoryMode, setViewingHistoryMode] = useState(false);

  // Comprehensive Dental Assessment Structured States
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [historyPresentIllness, setHistoryPresentIllness] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [pastDentalHistory, setPastDentalHistory] = useState('');
  const [extraoralExam, setExtraoralExam] = useState('');
  const [intraoralSoftTissue, setIntraoralSoftTissue] = useState('');
  const [intraoralPeriodontal, setIntraoralPeriodontal] = useState('');
  const [diagnosticAids, setDiagnosticAids] = useState('');
  const [formulatedDiagnoses, setFormulatedDiagnoses] = useState('');
  const [phasedTreatmentPlan, setPhasedTreatmentPlan] = useState('');

  // Enhanced Billing States with Dropdown
 // eslint-disable-next-line
  const [procedures, setProcedures] = useState([
    { id: 1, name: 'Consultation (Adult)', price: 50 },
    { id: 2, name: 'Consultation (Child)', price: 30 },
    { id: 3, name: 'Scaling and Polishing (Adult)', price: 400 },
    { id: 4, name: 'Scaling and Polishing (Child)', price: 200 },
    { id: 5, name: 'Fluoride Therapy', price: 300 },
    { id: 6, name: 'Pulpotomy', price: 500 },
    { id: 7, name: 'Pulpectomy', price: 600 },
    { id: 8, name: 'Pulp Capping', price: 500 },
    { id: 9, name: 'Temporary Restoration (Z.O.E)', price: 250 },
    { id: 10, name: 'G.I.C Restoration', price: 300 },
    { id: 11, name: 'Composite Restoration', price: 400 },
    { id: 12, name: 'Composite Veneering', price: 600 },
    { id: 13, name: 'Root Canal Treatment (Anterior Tooth)', price: 600 },
    { id: 15, name: 'Re-endo (Anterior)', price: 800 },
    { id: 14, name: 'Root Canal Treatment (Premolar)', price: 1000 },
    { id: 15, name: 'Re-endo (Premolar)', price: 1200 },
    { id: 15, name: 'Root Canal Treatment (Molar)', price: 1200 },
    { id: 16, name: 'Re-endo (Molar)', price: 1500 },
    { id: 17, name: 'PFM Crown', price: 1500 },
    { id: 18, name: 'Zirconia Crown', price: 3000 },
    { id: 19, name: 'Forceps Extraction (Adult)', price: 400 },
    { id: 20, name: 'Forceps Extraction (Child)', price: 250 },
    { id: 21, name: 'Surgical Extraction', price: 1500 },
    { id: 22, name: 'IMF', price: 3000 },
    { id: 23, name: 'Excision (Biopsy)', price: 600 },
    { id: 24, name: 'Composite Splinting', price: 800 },
    { id: 25, name: 'Dental Splinting', price: 1000 },
    { id: 26, name: 'Acrylic Denture', price: 600 },
    { id: 27, name: 'Acrylic Bridge', price: 1000 },
    { id: 28, name: 'Valplast Denture', price: 1200 },
    { id: 29, name: 'PFM Bridge', price: 1500 },
    { id: 30, name: 'Zirconia Bridge', price: 3000 },
    { id: 31, name: 'Whitening', price: 2000 },
    { id: 32, name: 'Enucleation and Curettage', price: 4000 },
    { id: 33, name: 'Porcelain Veneers', price: 3500 },
    { id: 34, name: 'Fixed Orthodontic Appliance (Braces)', price: 20000 },
    { id: 35, name: 'Removable Orthodontic Appliance', price: 3000 },
    { id: 36, name: 'Cementation / Recementation', price: 300 },
    { id: 37, name: 'Mecca Gold / Silver Crown Tooth Preparation and Cementation', price: 700 },
    { id: 38, name: 'Acrylic Denture Repair', price: 300 },
    { id: 39, name: 'X-Ray', price: 100 },
  ]);

  const [selectedProcedures, setSelectedProcedures] = useState([]);
  const [totalBill, setTotalBill] = useState(0);
  const [showBillingModal, setShowBillingModal] = useState(false);
  const [pendingBills, setPendingBills] = useState([]);

  const upperTeeth = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
  const lowerTeeth = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

  const conditionSchema = {
    HEALTHY: { label: 'Healthy', color: '#10b981', symbol: '✓' },
    CARIES: { label: 'Caries (Decay)', color: '#ef4444', symbol: '●' },
    MISSING: { label: 'Missing', color: '#64748b', symbol: '✕' },
    RCT: { label: 'Root Canal (RCT)', color: '#3b82f6', symbol: '▲' }
  };

  // eslint-disable-next-line  
  const getToothColor = (condition) => {
    return conditionSchema[condition]?.color || '#10b981';
  };

  // Load billing data directly from the backend server when a patient is selected
  useEffect(() => {
    const fetchLiveBillingData = async () => {
      if (!selectedPatient) return;

      // Reset local workspace states to zero before pulling clean records from the network database
      setSelectedProcedures([]);
      setTotalBill(0);

      try {
        // Query the centralized backend server for all live pending bills across the network
        const response = await fetch(`${API_BASE_URL}/receptionist.php?action=GET_PENDING_BILLS`, {
          mode: 'cors'
        });

        if (!response.ok) {
          throw new Error(`Server returned HTTP ${response.status}`);
        }

        const dataResult = await response.json();

        if (dataResult.success && Array.isArray(dataResult.bills)) {
          // Sync state with the centralized server records
          setPendingBills(dataResult.bills);

          // Look up if this specific selected patient already has a pending treatment bill saved on the server
          const existingActiveBill = dataResult.bills.find(
            (bill) => bill.patientCode === selectedPatient.unique_code
          );

          if (existingActiveBill) {
            // Normalize older saved bills that don't have a quantity field yet — default to 1
            const normalizedProcedures = (existingActiveBill.procedures || []).map(p => ({
              ...p,
              quantity: p.quantity || 1
            }));
            setSelectedProcedures(normalizedProcedures);
            setTotalBill(existingActiveBill.total || 0);
          }
        }
      } catch (networkFetchError) {
        console.error("Failed to retrieve live server billing state:", networkFetchError.message);
      }
    };

    fetchLiveBillingData();
  }, [selectedPatient]);

  // Add procedure to billing — selecting the same procedure again increases its quantity
  // rather than removing it, so repeatable procedures (e.g. multiple extractions) can be billed correctly.
  const addProcedure = (procedure) => {
    if (viewingHistoryMode) return;

    const existingIndex = selectedProcedures.findIndex(p => p.id === procedure.id);
    let updated;

    if (existingIndex > -1) {
      // Already on the invoice — just bump the quantity
      updated = selectedProcedures.map((p, i) =>
        i === existingIndex ? { ...p, quantity: (p.quantity || 1) + 1 } : p
      );
    } else {
      // First time this procedure is added on this invoice
      updated = [...selectedProcedures, { ...procedure, quantity: 1 }];
    }

    setSelectedProcedures(updated);
    const newTotal = updated.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
    setTotalBill(newTotal);
  };

  // Decrease quantity by 1; removes the line entirely once it reaches 0
  const decrementProcedure = (procedureId) => {
    if (viewingHistoryMode) return;

    const existingIndex = selectedProcedures.findIndex(p => p.id === procedureId);
    if (existingIndex === -1) return;

    const currentQty = selectedProcedures[existingIndex].quantity || 1;
    let updated;

    if (currentQty <= 1) {
      updated = selectedProcedures.filter((_, i) => i !== existingIndex);
    } else {
      updated = selectedProcedures.map((p, i) =>
        i === existingIndex ? { ...p, quantity: currentQty - 1 } : p
      );
    }

    setSelectedProcedures(updated);
    const newTotal = updated.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
    setTotalBill(newTotal);
  };

  // Remove a procedure line entirely, regardless of its quantity
  const removeProcedureLine = (procedureId) => {
    if (viewingHistoryMode) return;

    const updated = selectedProcedures.filter(p => p.id !== procedureId);
    setSelectedProcedures(updated);
    const newTotal = updated.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
    setTotalBill(newTotal);
  };

  // Save bill to central database server endpoints for remote retrieval across devices
  const saveBillToReceptionist = async () => {
    if (!selectedPatient || selectedProcedures.length === 0) {
      alert('Please select at least one procedure before saving.');
      return;
    }

    // Standardized bill profile structure compiled for server transfer
    const billRecord = {
      id: Date.now(),
      patientCode: selectedPatient.unique_code,
      patientName: `${selectedPatient.first_name} ${selectedPatient.last_name}`,
      patientAge: selectedPatient.age,
      patientContact: selectedPatient.contact,
      procedures: selectedProcedures, // Unified object naming key used across all storage media
      total: totalBill,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      dentistName: username,
      paidAmount: 0,
      paymentMethod: 'cash'
    };

    try {
      // 1. LIVE SERVER NETWORK TRANSMISSION: Commit bill payload details directly to the central relational database tables
      let response;
      try {
        response = await fetch(`${API_BASE_URL}/receptionist.php`, {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'SAVE_BILL',
            ...billRecord
          })
        });
      } catch (fetchThrowError) {
        const isHttpsPage = window.location.protocol === 'https:';
        const isHttpApi = API_BASE_URL.startsWith('http://');
        let diagnosis = fetchThrowError.message || 'Unknown network error';
        if (isHttpsPage && isHttpApi) {
          diagnosis = `Mixed Content blocked: this page is running on HTTPS but the API is plain HTTP (${API_BASE_URL}). Either serve the app over HTTP, or enable HTTPS on the API server.`;
        }
        throw new Error(`Request could not be sent. ${diagnosis}`);
      }

      if (!response.ok) {
        let serverMessage = '';
        try { serverMessage = await response.text(); } catch (_) { }
        throw new Error(`Server returned HTTP ${response.status}. ${serverMessage}`.trim());
      }

      const responseResult = await response.json();

      if (!responseResult.success) {
        throw new Error(responseResult.message || "Server rejected the bill transaction.");
      }

      alert(`Bill for ${selectedPatient.first_name} safely routed over network to receptionist laptop. Total: ₵${totalBill}`);

      // STATE CLEANUP: Clear workspace active states to conclude active consultation session pipelines
      setShowBillingModal(false);
      setSelectedPatient(null);
      setSelectedProcedures([]);
      setTotalBill(0);

    } catch (networkError) {
      console.error("Bill routing failure:", networkError);
      alert(
        `Failed to send bill to receptionist.\n\n` +
        `Reason: ${networkError.message}\n\n` +
        `Checklist:\n` +
        `1. Is the server machine on and reachable at ${API_BASE_URL}?\n` +
        `2. Open your browser Console (F12) for the exact blocked-reason.\n` +
        `3. If it says "CORS" — add Access-Control-Allow-Origin headers to your PHP files.\n` +
        `4. If it says "Mixed Content" — both the app and API must use the same protocol (both HTTP or both HTTPS).`
      );
    }
  };

  // Override default browser body margins on mount
  useEffect(() => {
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.body.style.boxSizing = 'border-box';

    return () => {
      document.body.style.margin = '';
      document.body.style.padding = '';
    };
  }, []);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 992);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync Active Waiting Room Feed
  const fetchQueue = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/dentist.php`, { mode: 'cors' });
      if (!response.ok) throw new Error("Network error");
      const data = await response.json();
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Queue sync error:", err);
      setErrorMessage("System link interrupted.");
    }
  };

  // Sync Past Case Files Archive Node
  const fetchArchive = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/dentist.php?archive=true`, { mode: 'cors' });
      if (!response.ok) throw new Error("Network error loading archive");
      const data = await response.json();
      setArchivePatients(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Archive lookup error:", err);
    }
  };

  useEffect(() => {
    fetchQueue();
    fetchArchive();
    const interval = setInterval(fetchQueue, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectPatient = (patient, isFromHistory = false) => {
    setSelectedPatient(patient);
    setClinicalNotes(patient.dentist_notes || '');
    setViewingHistoryMode(isFromHistory);

    try {
      const parsedNotes = JSON.parse(patient.dentist_notes);
      setChiefComplaint(parsedNotes.chiefComplaint || '');
      setHistoryPresentIllness(parsedNotes.historyPresentIllness || '');
      setMedicalHistory(parsedNotes.medicalHistory || '');
      setPastDentalHistory(parsedNotes.pastDentalHistory || '');
      setExtraoralExam(parsedNotes.extraoralExam || '');
      setIntraoralSoftTissue(parsedNotes.intraoralSoftTissue || '');
      setIntraoralPeriodontal(parsedNotes.intraoralPeriodontal || '');
      setDiagnosticAids(parsedNotes.diagnosticAids || '');
      setFormulatedDiagnoses(parsedNotes.formulatedDiagnoses || '');
      setPhasedTreatmentPlan(parsedNotes.phasedTreatmentPlan || '');
    } catch (e) {
      setChiefComplaint('');
      setHistoryPresentIllness('');
      setMedicalHistory('');
      setPastDentalHistory('');
      setExtraoralExam('');
      setIntraoralSoftTissue('');
      setIntraoralPeriodontal('');
      setDiagnosticAids('');
      setFormulatedDiagnoses(patient.dentist_notes || '');
      setPhasedTreatmentPlan('');
    }

    try {
      setToothData(patient.tooth_data ? JSON.parse(patient.tooth_data) : {});
    } catch (e) {
      console.error("Malformed tooth data payload:", e);
      setToothData({});
    }
    if (isMobile && isFromHistory) setShowArchive(false);
  };

  const handleToothClick = (toothNum) => {
    if (viewingHistoryMode) return;

    const currentCondition = toothData[toothNum] || 'HEALTHY';
    const conditionsOrder = ['HEALTHY', 'CARIES', 'MISSING', 'RCT'];
    const nextIndex = (conditionsOrder.indexOf(currentCondition) + 1) % conditionsOrder.length;
    const nextCondition = conditionsOrder[nextIndex];

    setToothData({ ...toothData, [toothNum]: nextCondition });
  };

  const handleSaveClinicalRecord = async () => {
    if (!selectedPatient || viewingHistoryMode) return;

    const packedClinicalNotes = JSON.stringify({
      chiefComplaint,
      historyPresentIllness,
      medicalHistory,
      pastDentalHistory,
      extraoralExam,
      intraoralSoftTissue,
      intraoralPeriodontal,
      diagnosticAids,
      formulatedDiagnoses,
      phasedTreatmentPlan
    });

    try {
      const response = await fetch(`${API_BASE_URL}/dentist.php`, {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unique_code: selectedPatient.unique_code,
          dentist_notes: packedClinicalNotes,
          tooth_data: JSON.stringify(toothData),
          status: 'Seen'
        })
      });

      const result = await response.json();
      if (result.success) {
        alert(`Clinical file signed and locked for ${selectedPatient.first_name}.`);
        setSelectedPatient(null);
        setClinicalNotes('');
        setToothData({});
        setSelectedProcedures([]);
        setTotalBill(0);

        setChiefComplaint('');
        setHistoryPresentIllness('');
        setMedicalHistory('');
        setPastDentalHistory('');
        setExtraoralExam('');
        setIntraoralSoftTissue('');
        setIntraoralPeriodontal('');
        setDiagnosticAids('');
        setFormulatedDiagnoses('');
        setPhasedTreatmentPlan('');

        fetchQueue();
        fetchArchive();
      } else {
        alert("Transaction failed: " + result.message);
      }
    } catch (err) {
      console.error("Transmission breakdown:", err);
    }
  };

  // Filter archived list
  const filteredArchive = archivePatients.filter(p =>
    `${p.first_name} ${p.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.unique_code && p.unique_code.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Filter attendance queue feed list
  const filteredPatients = patients.filter(p =>
    `${p.first_name} ${p.last_name}`.toLowerCase().includes(queueSearchQuery.toLowerCase()) ||
    (p.unique_code && p.unique_code.toLowerCase().includes(queueSearchQuery.toLowerCase()))
  );

  // Calculate distinct counts for dynamic waiting header numbers
  const trueWaitingCount = patients.filter(p => p.status !== 'Seen').length;

  // ─── ADVANCED AESTHETIC STYLES ───────────────────────────────────────────────
  const styles = {
    wrapper: {
      background: 'linear-gradient(135deg, #021810 0%, #042018 50%, #06150f 100%)',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      width: '100vw',
      padding: 0,
      margin: 0,
      color: '#f1f5f9',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      position: 'relative',
      overflow: 'hidden'
    },
    navbar: {
      background: 'rgba(10, 20, 45, 0.85)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(59, 130, 246, 0.15)',
      padding: '16px 28px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      zIndex: 10,
      boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 -1px 0 rgba(255,255,255,0.05)'
    },
    mainDashboard: {
      display: 'flex',
      flexDirection: isMobile ? 'column' : 'row',
      flex: 1,
      overflow: 'hidden',
      position: 'relative'
    },
    sidebarPanel: {
      width: isMobile ? '100%' : '380px',
      flexShrink: 0,
      background: 'rgba(10, 18, 38, 0.6)',
      backdropFilter: 'blur(12px)',
      borderRight: '1px solid rgba(51, 65, 85, 0.6)',
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      boxShadow: '4px 0 24px rgba(0,0,0,0.2)'
    },
    workspacePanel: {
      flex: 1,
      padding: isMobile ? '20px' : '36px',
      overflowY: 'auto',
      scrollbarWidth: 'thin',
      scrollbarColor: '#0f4a3c transparent'
    },
    archiveOverlay: {
      position: 'absolute',
      top: 0,
      right: showArchive ? 0 : '-420px',
      width: isMobile ? '100%' : '400px',
      height: '100%',
      background: 'rgba(10, 18, 38, 0.95)',
      backdropFilter: 'blur(16px)',
      borderLeft: '1px solid rgba(51, 65, 85, 0.6)',
      boxShadow: '-8px 0 32px rgba(0,0,0,0.6)',
      transition: 'right 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      zIndex: 20,
      display: 'flex',
      flexDirection: 'column'
    },
    assessmentCard: {
      background: 'rgba(10, 18, 38, 0.75)',
      backdropFilter: 'blur(12px)',
      padding: '28px',
      borderRadius: '20px',
      border: '1px solid rgba(51, 65, 85, 0.6)',
      marginBottom: '24px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)'
    },
    assessmentGrid: {
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
      gap: '24px',
      marginBottom: '10px'
    },
    odontogramCard: {
      background: 'rgba(10, 18, 38, 0.75)',
      backdropFilter: 'blur(12px)',
      padding: '32px',
      borderRadius: '20px',
      border: '1px solid rgba(51, 65, 85, 0.6)',
      marginBottom: '24px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)'
    },
    jawRow: {
      display: 'grid',
      gridTemplateColumns: 'repeat(16, 1fr)',
      gap: '8px',
      margin: '16px 0 24px 0',
      overflowX: 'auto',
      paddingBottom: '8px'
    },
    toothBox: (condition) => {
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
        cursor: viewingHistoryMode ? 'default' : 'pointer',
        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: isHealthy ? 'inset 0 1px 3px rgba(0,0,0,0.3)' : `0 0 12px ${target.color}25, inset 0 1px 3px ${target.color}40`,
        userSelect: 'none'
      };
    },
    clinicalInput: {
      width: '100%',
      height: '110px',
      padding: '14px',
      borderRadius: '12px',
      background: 'rgba(2, 8, 23, 0.6)',
      border: '1px solid rgba(51, 65, 85, 0.8)',
      fontSize: '14px',
      color: '#f1f5f9',
      boxSizing: 'border-box',
      outline: 'none',
      resize: 'vertical',
      fontFamily: '"Inter", sans-serif',
      transition: 'border-color 0.2s, box-shadow 0.2s',
      boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.3)'
    },
    billingModal: {
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.88)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100,
      backdropFilter: 'blur(8px)',
      padding: '20px'
    },
    billingModalContent: {
      background: 'linear-gradient(160deg, #0a1f1a 0%, #0d2620 100%)',
      borderRadius: '20px',
      border: '1px solid rgba(59, 130, 246, 0.2)',
      padding: '36px',
      maxWidth: '640px',
      width: '100%',
      maxHeight: '90vh',
      overflowY: 'auto',
      boxShadow: '0 24px 80px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.05)',
      scrollbarWidth: 'thin',
      scrollbarColor: '#0f4a3c transparent'
    },
    sectionHeading: {
      color: '#e2e8f0',
      fontSize: '15px',
      fontWeight: '700',
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
      marginBottom: '16px',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
    },
    label: {
      color: '#64748b',
      fontSize: '11px',
      fontWeight: '600',
      marginBottom: '8px',
      display: 'block',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
    }
  };

  // Shared focus/blur handlers for inputs
  const onFocus = (e) => {
    e.target.style.borderColor = 'rgba(59, 130, 246, 0.7)';
    e.target.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.12), inset 0 1px 3px rgba(0,0,0,0.3)';
  };
  const onBlur = (e) => {
    e.target.style.borderColor = 'rgba(51, 65, 85, 0.8)';
    e.target.style.boxShadow = 'inset 0 1px 3px rgba(0,0,0,0.3)';
  };

  // BillingModal is defined as a standalone component below DentistPage (see end of file)
  // so React doesn't recreate its function identity — and therefore its <select> DOM node —
  // on every keystroke or state change elsewhere in DentistPage.

  return (
    <div style={styles.wrapper}>
      {/* ── Inject global CSS for advanced hover states & scrollbars ── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

        @keyframes gradientShift { 
          0% { background-position: 0% 50% } 
          50% { background-position: 100% 50% } 
          100% { background-position: 0% 50% } 
        }
        @keyframes slideUpFade { 
          from { opacity: 0; transform: translateY(40px) scale(0.98); } 
          to { opacity: 1; transform: translateY(0) scale(1); } 
        }
        @keyframes slideDownFade { 
          from { opacity: 0; transform: translateY(-20px); } 
          to { opacity: 1; transform: translateY(0); } 
        }
        @keyframes pulseAlert {
          0% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); }
          70% { box-shadow: 0 0 0 10px rgba(245, 158, 11, 0); }
          100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0); }
        }

        input::placeholder, textarea::placeholder { color: #475569; }
        select option { background: #0a1f1a; color: #f1f5f9; }
        
        .patient-card:hover { border-color: rgba(59, 130, 246, 0.6) !important; background: rgba(59, 130, 246, 0.08) !important; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.2); }
        .patient-card.active { border-color: #2dd4bf !important; background: rgba(45,212,191,0.15) !important; box-shadow: inset 0 0 0 1px #2dd4bf; }
        
        .tooth-box:hover { transform: translateY(-3px) scale(1.05); z-index: 2; box-shadow: 0 8px 16px rgba(0,0,0,0.4) !important; }
        
        .btn-blue:hover { opacity: 0.9; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(37, 99, 235, 0.4); }
        .btn-cancel:hover { background: rgba(51,65,85,0.4) !important; border-color: rgba(71,85,105,0.8) !important; color: #f1f5f9 !important; }
        .remove-btn:hover { background: rgba(239,68,68,0.2) !important; }
        .close-btn:hover { background: rgba(255,255,255,0.1) !important; color: #fff !important; }
        
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(51, 65, 85, 0.6); border-radius: 6px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(71, 85, 105, 0.8); }
      `}</style>

      {/* Top Banner */}
      <div style={styles.navbar}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #10b981, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)' }}>🩺</div>
          <div>
            <h2 style={{ color: '#f1f5f9', margin: 0, fontSize: '16px', fontWeight: '600', letterSpacing: '0.01em' }}>Clinika Sync</h2>
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>Dentist Workspace</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <button onClick={() => { fetchArchive(); setShowArchive(true); }} style={{ background: 'rgba(245,158,11,0.1)', color: '#fbbf24', padding: '8px 16px', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '12px', transition: 'all 0.2s' }}>
            📋 Case Archives
          </button>
          <div style={{ height: '24px', width: '1px', background: 'rgba(51,65,85,0.6)' }}></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'rgba(45,212,191,0.2)', color: '#5eead4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700' }}>{username.charAt(0)}</span>
            <span style={{ fontSize: '13px', color: '#e2e8f0', fontWeight: '500' }}>Dr. {username}</span>
          </div>
          <button onClick={onLogout} style={{ background: 'rgba(239,68,68,0.08)', color: '#f87171', padding: '8px 16px', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '12px', transition: 'all 0.2s' }}>Sign Out</button>
        </div>
      </div>

      <div style={styles.mainDashboard}>
        {/* Waiting Sidebar */}
        <div style={styles.sidebarPanel}>
          <div style={{ padding: '24px 20px', borderBottom: '1px solid rgba(51, 65, 85, 0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{ fontWeight: '700', fontSize: '15px', color: '#e2e8f0', letterSpacing: '0.02em' }}>Attendance Feed</span>
              <span style={{ fontSize: '11px', padding: '4px 10px', background: 'rgba(45,212,191,0.15)', color: '#5eead4', borderRadius: '20px', border: '1px solid rgba(45,212,191,0.3)', fontWeight: '700' }}>{trueWaitingCount} Waiting</span>
            </div>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#10b981', fontSize: '14px', pointerEvents: 'none' }}>🔍</div>
              <input
                type="text"
                placeholder="Search active queue..."
                value={queueSearchQuery}
                onChange={(e) => setQueueSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: '10px', background: 'rgba(2, 8, 23, 0.5)', border: '1px solid rgba(51, 65, 85, 0.8)', color: '#f1f5f9', outline: 'none', fontSize: '13px', boxSizing: 'border-box', transition: 'all 0.2s' }}
                onFocus={onFocus} onBlur={onBlur}
              />
            </div>
          </div>

          <div style={{ overflowY: 'auto', flex: 1, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {errorMessage && <div style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', padding: '10px', borderRadius: '8px', fontSize: '12px', textAlign: 'center', border: '1px solid rgba(239,68,68,0.2)' }}>{errorMessage}</div>}

            {filteredPatients.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#475569', padding: '40px 10px', fontSize: '13px', fontStyle: 'italic' }}>
                <div style={{ fontSize: '24px', marginBottom: '8px', opacity: 0.5 }}>📭</div>
                {queueSearchQuery ? "No matches found." : "The waiting room is clear."}
              </div>
            ) : (
              filteredPatients.map((p) => {
                const isSeen = p.status === 'Seen';
                const isActive = selectedPatient?.id === p.id && !viewingHistoryMode;
                return (
                  <div
                    key={p.id}
                    className={`patient-card ${isActive ? 'active' : ''}`}
                    style={{ padding: '16px', borderRadius: '12px', background: 'rgba(30, 41, 59, 0.4)', border: '1px solid rgba(51, 65, 85, 0.5)', cursor: 'pointer', transition: 'all 0.2s' }}
                    onClick={() => handleSelectPatient(p, false)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div style={{ fontWeight: '600', fontSize: '14px', color: isActive ? '#fff' : '#e2e8f0' }}>{p.first_name} {p.last_name}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          title="Send SMS to patient"
                          onClick={(e) => { e.stopPropagation(); setMessagingPatient(p); }}
                          style={{ background: 'rgba(45,212,191,0.1)', border: '1px solid rgba(45,212,191,0.25)', color: '#5eead4', width: '26px', height: '26px', borderRadius: '7px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                        >📱</button>
                        <span style={{ fontSize: '9px', padding: '3px 8px', borderRadius: '20px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', background: isSeen ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: isSeen ? '#34d399' : '#fbbf24', border: `1px solid ${isSeen ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}` }}>
                          {p.status || 'Waiting'}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', alignItems: 'flex-end' }}>
                      <div>
                        <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>{p.unique_code}</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>{p.visit_purpose || 'Consultation'}</div>
                      </div>
                      <div style={{ fontSize: '12px', fontWeight: '600', color: '#cbd5e1' }}>{p.age}y</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Dynamic Workspace Panel */}
        <div style={styles.workspacePanel}>
          {selectedPatient ? (
            <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '28px', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid rgba(51,65,85,0.4)', paddingBottom: '20px' }}>
                <div>
                  {viewingHistoryMode ? (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', padding: '4px 12px', borderRadius: '6px', border: '1px solid rgba(245, 158, 11, 0.3)', fontSize: '11px', fontWeight: '700', letterSpacing: '0.05em', marginBottom: '12px' }}>
                      <span>📜</span> ARCHIVE RECORD (READ-ONLY)
                    </div>
                  ) : (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '4px 12px', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.3)', fontSize: '11px', fontWeight: '700', letterSpacing: '0.05em', marginBottom: '12px' }}>
                      <span style={{ width: '6px', height: '6px', background: '#10b981', borderRadius: '50%', display: 'inline-block' }}></span> ACTIVE SESSION
                    </div>
                  )}
                  <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '800', letterSpacing: '-0.02em', color: '#fff' }}>
                    {selectedPatient.first_name} {selectedPatient.last_name}
                  </h2>
                  <div style={{ color: '#94a3b8', fontSize: '13px', marginTop: '6px', display: 'flex', gap: '16px' }}>
                    <span><strong style={{ color: '#cbd5e1' }}>ID:</strong> <span style={{ fontFamily: 'monospace' }}>{selectedPatient.unique_code}</span></span>
                    <span><strong style={{ color: '#cbd5e1' }}>Age:</strong> {selectedPatient.age}</span>
                    <span><strong style={{ color: '#cbd5e1' }}>Sex:</strong> {selectedPatient.sex || 'N/A'}</span>
                  </div>
                </div>

                {!viewingHistoryMode && (
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={() => setMessagingPatient(selectedPatient)} className="btn-blue" style={{ background: 'rgba(45,212,191,0.12)', color: '#5eead4', padding: '12px 20px', border: '1px solid rgba(45,212,191,0.3)', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '14px', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>📱</span> Message
                    </button>
                    <button onClick={() => setShowBillingModal(true)} className="btn-blue" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', padding: '12px 24px', border: '1px solid rgba(16,185,129,0.4)', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '14px', boxShadow: '0 4px 16px rgba(16,185,129,0.3)', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>💳</span> Manage Billing
                    </button>
                  </div>
                )}
              </div>

              {/* CLINICAL ASSESSMENT PHASE 1 */}
              <div style={styles.assessmentCard}>
                <div style={styles.sectionHeading}>
                  <div style={{ width: '3px', height: '16px', background: 'linear-gradient(180deg, #2dd4bf, #0f766e)', borderRadius: '2px' }}></div>
                  Step 1 & 2: Subjective Anamnesis
                </div>
                <div style={styles.assessmentGrid}>
                  <div>
                    <label style={styles.label}>Chief Complaint (CC)</label>
                    <textarea style={styles.clinicalInput} value={chiefComplaint} onChange={(e) => setChiefComplaint(e.target.value)} disabled={viewingHistoryMode} placeholder="Primary reason for visit..." onFocus={onFocus} onBlur={onBlur} />
                  </div>
                  <div>
                    <label style={styles.label}>History of Present Illness (HPI)</label>
                    <textarea style={styles.clinicalInput} value={historyPresentIllness} onChange={(e) => setHistoryPresentIllness(e.target.value)} disabled={viewingHistoryMode} placeholder="Onset, location, duration..." onFocus={onFocus} onBlur={onBlur} />
                  </div>
                </div>
              </div>

              {/* CLINICAL ASSESSMENT PHASE 2 */}
              <div style={styles.assessmentCard}>
                <div style={styles.sectionHeading}>
                  <div style={{ width: '3px', height: '16px', background: 'linear-gradient(180deg, #8b5cf6, #6d28d9)', borderRadius: '2px' }}></div>
                  Step 3 & 4: Medical & Dental History
                </div>
                <div style={styles.assessmentGrid}>
                  <div>
                    <label style={styles.label}>Medical History (MH)</label>
                    <textarea style={styles.clinicalInput} value={medicalHistory} onChange={(e) => setMedicalHistory(e.target.value)} disabled={viewingHistoryMode} placeholder="Systemic conditions, allergies..." onFocus={onFocus} onBlur={onBlur} />
                  </div>
                  <div>
                    <label style={styles.label}>Past Dental History (PDH)</label>
                    <textarea style={styles.clinicalInput} value={pastDentalHistory} onChange={(e) => setPastDentalHistory(e.target.value)} disabled={viewingHistoryMode} placeholder="Previous interventions..." onFocus={onFocus} onBlur={onBlur} />
                  </div>
                </div>
              </div>

              {/* CLINICAL ASSESSMENT PHASE 3 */}
              <div style={styles.assessmentCard}>
                <div style={styles.sectionHeading}>
                  <div style={{ width: '3px', height: '16px', background: 'linear-gradient(180deg, #ec4899, #be185d)', borderRadius: '2px' }}></div>
                  Step 5 & 6: Objective Examination
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: '24px' }}>
                  <div>
                    <label style={styles.label}>Extraoral Exam (EOE)</label>
                    <textarea style={styles.clinicalInput} value={extraoralExam} onChange={(e) => setExtraoralExam(e.target.value)} disabled={viewingHistoryMode} placeholder="Symmetry, TMJ..." onFocus={onFocus} onBlur={onBlur} />
                  </div>
                  <div>
                    <label style={styles.label}>Intraoral Soft Tissue</label>
                    <textarea style={styles.clinicalInput} value={intraoralSoftTissue} onChange={(e) => setIntraoralSoftTissue(e.target.value)} disabled={viewingHistoryMode} placeholder="Palate, tongue..." onFocus={onFocus} onBlur={onBlur} />
                  </div>
                  <div>
                    <label style={styles.label}>Intraoral Hard Tissue</label>
                    <textarea style={styles.clinicalInput} value={intraoralPeriodontal} onChange={(e) => setIntraoralPeriodontal(e.target.value)} disabled={viewingHistoryMode} placeholder="Probing depths, recession..." onFocus={onFocus} onBlur={onBlur} />
                  </div>
                </div>
              </div>

              {/* ODONTOGRAM */}
              <div style={styles.odontogramCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                  <div style={styles.sectionHeading}><div style={{ width: '3px', height: '16px', background: 'linear-gradient(180deg, #06b6d4, #0369a1)', borderRadius: '2px' }}></div> FDI Notation Odontogram</div>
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
                <div style={styles.jawRow}>
                  {upperTeeth.map((num) => {
                    const status = toothData[num] || 'HEALTHY';
                    const cond = conditionSchema[status];
                    return (
                      <div key={num} className="tooth-box" style={styles.toothBox(status)} onClick={() => handleToothClick(num)}>
                        <span style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8' }}>{num}</span>
                        <span style={{ fontSize: '18px', color: cond.color, fontWeight: '900', textShadow: status !== 'HEALTHY' ? `0 0 8px ${cond.color}80` : 'none' }}>{cond.symbol}</span>
                      </div>
                    );
                  })}
                </div>

                <div style={{ height: '1px', background: 'linear-gradient(90deg, transparent, rgba(51,65,85,0.8), transparent)', margin: '32px 0' }}></div>

                {/* Lower Mandibular Arch */}
                <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', textAlign: 'center' }}>Mandibular Arch (Lower)</div>
                <div style={styles.jawRow}>
                  {lowerTeeth.map((num) => {
                    const status = toothData[num] || 'HEALTHY';
                    const cond = conditionSchema[status];
                    return (
                      <div key={num} className="tooth-box" style={styles.toothBox(status)} onClick={() => handleToothClick(num)}>
                        <span style={{ fontSize: '18px', color: cond.color, fontWeight: '900', textShadow: status !== 'HEALTHY' ? `0 0 8px ${cond.color}80` : 'none' }}>{cond.symbol}</span>
                        <span style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8' }}>{num}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* CLINICAL ASSESSMENT PHASE 4 */}
              <div style={styles.assessmentCard}>
                <div style={styles.sectionHeading}>
                  <div style={{ width: '3px', height: '16px', background: 'linear-gradient(180deg, #f59e0b, #b45309)', borderRadius: '2px' }}></div>
                  Step 7, 8 & 9: Diagnostics & Planning
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  <div>
                    <label style={styles.label}>Diagnostic Aids & Radiographs</label>
                    <textarea style={{ ...styles.clinicalInput, height: '80px' }} value={diagnosticAids} onChange={(e) => setDiagnosticAids(e.target.value)} disabled={viewingHistoryMode} placeholder="X-ray interpretations..." onFocus={onFocus} onBlur={onBlur} />
                  </div>
                  <div>
                    <label style={styles.label}>Formulated Diagnoses</label>
                    <textarea style={{ ...styles.clinicalInput, height: '80px' }} value={formulatedDiagnoses} onChange={(e) => setFormulatedDiagnoses(e.target.value)} disabled={viewingHistoryMode} placeholder="Primary and secondary diagnoses..." onFocus={onFocus} onBlur={onBlur} />
                  </div>
                  <div>
                    <label style={styles.label}>Phased Treatment Plan</label>
                    <textarea style={{ ...styles.clinicalInput, height: '120px' }} value={phasedTreatmentPlan} onChange={(e) => setPhasedTreatmentPlan(e.target.value)} disabled={viewingHistoryMode} placeholder="1. Emergency Phase&#10;2. Disease Control..." onFocus={onFocus} onBlur={onBlur} />
                  </div>
                </div>
              </div>

              {/* Form Action Controls */}
              <div style={{ marginTop: '32px', marginBottom: '60px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                {!viewingHistoryMode ? (
                  <button onClick={handleSaveClinicalRecord} className="btn-blue" style={{ flex: 1, minWidth: '250px', background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)', color: 'white', padding: '16px 32px', border: '1px solid rgba(13,148,136,0.4)', borderRadius: '12px', cursor: 'pointer', fontWeight: '700', fontSize: '15px', boxShadow: '0 4px 20px rgba(13,148,136,0.4)', transition: 'all 0.2s', letterSpacing: '0.02em' }}>
                    ✓ Sign & Lock Clinical Record
                  </button>
                ) : (
                  <button onClick={() => setSelectedPatient(null)} className="btn-cancel" style={{ flex: 1, minWidth: '250px', background: 'rgba(30,41,59,0.5)', color: '#cbd5e1', padding: '16px 32px', border: '1px solid rgba(71,85,105,0.6)', borderRadius: '12px', cursor: 'pointer', fontWeight: '600', fontSize: '15px', transition: 'all 0.2s' }}>
                    ✕ Close Archive View
                  </button>
                )}
              </div>

            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#64748b', textAlign: 'center', padding: '20px' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '24px', background: 'rgba(30,41,59,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', marginBottom: '24px', border: '1px solid rgba(51,65,85,0.4)' }}>🩻</div>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '20px', color: '#e2e8f0', fontWeight: '600' }}>Workspace Idle</h3>
              <p style={{ margin: 0, fontSize: '14px', maxWidth: '350px', lineHeight: '1.6' }}>Select a patient from the attendance feed or access the case archives to begin charting.</p>
            </div>
          )}
        </div>

        {/* SIDE-OVER ARCHIVE PANEL */}
        <div style={styles.archiveOverlay}>
          <div style={{ padding: '24px', borderBottom: '1px solid rgba(51, 65, 85, 0.6)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(2,8,23,0.4)' }}>
            <span style={{ fontWeight: '700', color: '#e2e8f0', fontSize: '15px' }}>Database Archives</span>
            <button onClick={() => setShowArchive(false)} className="close-btn" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', fontSize: '18px', cursor: 'pointer', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}>
              ✕
            </button>
          </div>

          <div style={{ padding: '20px', borderBottom: '1px solid rgba(51, 65, 85, 0.4)' }}>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#fbbf24', fontSize: '14px', pointerEvents: 'none' }}>🔍</div>
              <input
                type="text"
                placeholder="Search history logs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: '10px', background: 'rgba(2, 8, 23, 0.5)', border: '1px solid rgba(51, 65, 85, 0.8)', color: '#f1f5f9', outline: 'none', fontSize: '13px', boxSizing: 'border-box', transition: 'all 0.2s' }}
                onFocus={(e) => { e.target.style.borderColor = 'rgba(245, 158, 11, 0.6)'; e.target.style.boxShadow = '0 0 0 3px rgba(245, 158, 11, 0.15)'; }}
                onBlur={onBlur}
              />
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filteredArchive.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#64748b', padding: '40px 10px', fontSize: '13px', fontStyle: 'italic' }}>
                <div style={{ fontSize: '24px', marginBottom: '8px', opacity: 0.5 }}>📂</div>
                No records match your criteria.
              </div>
            ) : (
              filteredArchive.map((p) => {
                const isActive = selectedPatient?.id === p.id && viewingHistoryMode;
                return (
                  <div
                    key={p.id}
                    style={{ padding: '16px', borderRadius: '12px', background: isActive ? 'rgba(245, 158, 11, 0.15)' : 'rgba(30, 41, 59, 0.4)', border: `1px solid ${isActive ? '#fbbf24' : 'rgba(51, 65, 85, 0.5)'}`, cursor: 'pointer', transition: 'all 0.2s', boxShadow: isActive ? 'inset 0 0 0 1px #fbbf24' : 'none' }}
                    onClick={() => handleSelectPatient(p, true)}
                  >
                    <div style={{ fontWeight: '600', fontSize: '14px', display: 'flex', justifyContent: 'space-between', color: isActive ? '#fff' : '#e2e8f0' }}>
                      <span>{p.first_name} {p.last_name}</span>
                      <span style={{ fontSize: '11px', color: isActive ? '#fbbf24' : '#94a3b8' }}>{p.age}y</span>
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace', marginTop: '6px' }}>{p.unique_code}</div>
                    {p.created_at && (
                      <div style={{ fontSize: '10px', color: '#fbbf24', marginTop: '10px', textAlign: 'right', fontWeight: '600', letterSpacing: '0.05em' }}>
                        🗓️ {new Date(p.created_at).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {showBillingModal && selectedPatient && (
        <BillingModal
          styles={styles}
          selectedPatient={selectedPatient}
          procedures={procedures}
          selectedProcedures={selectedProcedures}
          totalBill={totalBill}
          addProcedure={addProcedure}
          decrementProcedure={decrementProcedure}
          removeProcedureLine={removeProcedureLine}
          saveBillToReceptionist={saveBillToReceptionist}
          setShowBillingModal={setShowBillingModal}
          onFocus={onFocus}
          onBlur={onBlur}
        />
      )}
      <PaymentSummaryTab patientsList={pendingBills} />

      {messagingPatient && (
        <MessagePatientModal
          patient={messagingPatient}
          sender={{ username, role: 'dentist' }}
          onClose={() => setMessagingPatient(null)}
        />
      )}
    </div>
  );
};

// ============================================================
// BillingModal — extracted as a standalone, top-level component.
//
// WHY: When this was defined as a nested function inside DentistPage,
// React recreated a brand new BillingModal function on every single
// re-render of DentistPage (which happens on every keystroke, every
// poll tick, every state change anywhere in the page). React treats
// a new function identity as a completely different component type,
// so it unmounted and remounted the entire modal — including the
// native <select> DOM node — on every render. Since selecting a
// procedure itself triggers a state update (and therefore a
// re-render), the dropdown's own DOM node was being torn down in the
// middle of the same click that opened it, which is what produced
// the "disintegrating" / flickering effect.
//
// Defining it here, at module scope, means its function identity
// never changes — React now correctly treats it as the SAME
// component across re-renders and only updates the parts of the DOM
// that actually changed, instead of unmounting/remounting the modal.
//
// The <select> below is also now a fully CONTROLLED input (value
// is always reset to "" via state rather than mutating e.target.value
// directly), which removes the second source of DOM/React state
// fighting over who owns the dropdown's value.
// ============================================================
const BillingModal = ({
  styles,
  selectedPatient,
  procedures,
  selectedProcedures,
  totalBill,
  addProcedure,
  decrementProcedure,
  removeProcedureLine,
  saveBillToReceptionist,
  setShowBillingModal,
  onFocus,
  onBlur,
}) => {
  // Controlled value for the procedure picker — always snaps back to ""
  // after a selection, via state rather than direct DOM mutation.
  const [pickerValue, setPickerValue] = useState('');

  const handlePickerChange = (e) => {
    const procId = parseInt(e.target.value, 10);
    const procedure = procedures.find(p => p.id === procId);
    if (procedure) {
      addProcedure(procedure);
    }
    setPickerValue('');
  };

  return (
    <div style={styles.billingModal} onClick={() => setShowBillingModal(false)}>
      <div style={styles.billingModalContent} onClick={(e) => e.stopPropagation()}>

        <div style={{ marginBottom: '24px', paddingBottom: '20px', borderBottom: '1px solid rgba(51,65,85,0.5)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: '11px', color: '#2dd4bf', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>Procedure Ledger</div>
            <h2 style={{ color: '#f1f5f9', margin: 0, fontSize: '20px', fontWeight: '700' }}>{selectedPatient?.first_name} {selectedPatient?.last_name}</h2>
          </div>
          <button onClick={() => setShowBillingModal(false)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', fontSize: '18px', cursor: 'pointer', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }} className="close-btn">
            ✕
          </button>
        </div>

        {/* Procedures Dropdown — now a fully controlled select */}
        <div style={{ marginBottom: '28px' }}>
          <label style={styles.label}>Select Treatment Procedures</label>
          <select
            value={pickerValue}
            onChange={handlePickerChange}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '12px',
              background: 'rgba(2, 8, 23, 0.6)',
              border: '1px solid rgba(51, 65, 85, 0.8)',
              color: '#f1f5f9',
              fontSize: '14px',
              cursor: 'pointer',
              boxSizing: 'border-box',
              outline: 'none',
              appearance: 'none',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 16px center',
            }}
            onFocus={onFocus} onBlur={onBlur}
          >
            <option value="">-- Click to Browse Tariff Items --</option>
            {procedures.map(proc => (
              <option key={proc.id} value={proc.id}>
                {proc.name} - ₵{proc.price}
              </option>
            ))}
          </select>
        </div>

        {/* Selected Procedures List */}
        <div style={{ background: 'rgba(2,8,23,0.5)', border: '1px solid rgba(51,65,85,0.4)', borderRadius: '16px', padding: '20px', marginBottom: '24px' }}>
          <div style={{ fontSize: '11px', color: '#475569', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '16px' }}>
            Invoiced Lines ({selectedProcedures.length})
          </div>

          {selectedProcedures.length === 0 ? (
            <p style={{ color: '#475569', fontSize: '13px', textAlign: 'center', margin: '20px 0', fontStyle: 'italic' }}>
              No items selected. Use the dropdown above to add procedures.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '250px', overflowY: 'auto', paddingRight: '4px' }}>
              {selectedProcedures.map((proc, idx) => {
                const qty = proc.quantity || 1;
                const lineSubtotal = proc.price * qty;
                return (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'rgba(30, 41, 59, 0.4)', borderRadius: '10px', border: '1px solid rgba(51, 65, 85, 0.5)', gap: '12px' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: '0 0 4px 0', color: '#f1f5f9', fontSize: '14px', fontWeight: '500' }}>{proc.name}</p>
                      <p style={{ margin: 0, color: '#64748b', fontSize: '12px' }}>₵{proc.price} × {qty} = <span style={{ color: '#10b981', fontWeight: '600' }}>₵{lineSubtotal}</span></p>
                    </div>

                    {/* Quantity stepper */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(2,8,23,0.5)', borderRadius: '8px', padding: '4px 6px', flexShrink: 0 }}>
                      <button
                        onClick={() => decrementProcedure(proc.id)}
                        style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171', border: '1px solid rgba(239,68,68,0.25)', width: '26px', height: '26px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}
                        title="Decrease quantity"
                      >
                        −
                      </button>
                      <span style={{ color: '#f1f5f9', fontSize: '14px', fontWeight: '700', minWidth: '20px', textAlign: 'center' }}>{qty}</span>
                      <button
                        onClick={() => addProcedure(proc)}
                        style={{ background: 'rgba(16,185,129,0.12)', color: '#34d399', border: '1px solid rgba(16,185,129,0.25)', width: '26px', height: '26px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}
                        title="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    <button onClick={() => removeProcedureLine(proc.id)} style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', fontWeight: '600', transition: 'all 0.2s', flexShrink: 0 }} className="remove-btn">
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid rgba(59,130,246,0.3)' }}>
            <span style={{ color: '#94a3b8', fontSize: '14px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Grand Total</span>
            <span style={{ color: '#5eead4', fontSize: '24px', fontWeight: '800' }}>₵{totalBill}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '16px' }}>
          <button onClick={() => setShowBillingModal(false)} className="btn-cancel" style={{ flex: 1, padding: '14px', background: 'transparent', border: '1px solid rgba(71,85,105,0.6)', borderRadius: '12px', color: '#94a3b8', cursor: 'pointer', fontWeight: '600', transition: 'all 0.2s' }}>
            Cancel
          </button>
          <button onClick={saveBillToReceptionist} disabled={selectedProcedures.length === 0} className="btn-blue" style={{ flex: 2, padding: '14px', background: selectedProcedures.length === 0 ? 'rgba(51, 65, 85, 0.5)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)', border: selectedProcedures.length === 0 ? '1px solid rgba(71, 85, 105, 0.3)' : '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '12px', color: selectedProcedures.length === 0 ? '#64748b' : 'white', cursor: selectedProcedures.length === 0 ? 'not-allowed' : 'pointer', fontWeight: '700', transition: 'all 0.2s', boxShadow: selectedProcedures.length === 0 ? 'none' : '0 4px 16px rgba(16, 185, 129, 0.3)' }}>
            🚀 Forward to Reception
          </button>
        </div>
      </div>
    </div>
  );
};

export default DentistPage;