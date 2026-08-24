import React, { useState, useEffect } from 'react';
import PaymentSummaryTab from './PaymentSummaryTab';
import MessagePatientModal from './MessagePatientModal';
import MessageAllModal from './MessageAllModal';
import API_BASE_URL from '../config'; // Imported configuration to fix network routing

const ReceptionistPage = ({ username, onLogout, allPatients, setAllPatients }) => {
  // Form State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [age, setAge] = useState('');
  const [contact, setContact] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [relationship, setRelationship] = useState('');
  const [address, setAddress] = useState('');
  const [uniqueCode, setUniqueCode] = useState('');
  const [sex, setSex] = useState('Male');
  const [visitPurpose, setVisitPurpose] = useState('Consultation');
  const [adSource, setAdSource] = useState('Been Here');

  // Database Search States
  const [dbSearchQuery, setDbSearchQuery] = useState('');
  const [dbSearchResults, setDbSearchResults] = useState([]);
  const [isSearchingDb, setIsSearchingDb] = useState(false);

  // --- Billing and Active Queue State Hooks ---
  const [pendingBills, setPendingBills] = useState([]);
  const [selectedBill, setSelectedBill] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [amountPaidInput, setAmountPaidInput] = useState("");
  const [isFetchingBills, setIsFetchingBills] = useState(false);
  // eslint-disable-next-line
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [paymentMethod, setPaymentMethod] = useState('cash');

  // --- Expenses State Hooks (NEW) ---
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseCost, setExpenseCost] = useState('');
  const [expenseMode, setExpenseMode] = useState('cash');
  const [dailyExpenses, setDailyExpenses] = useState([]);

  // --- Messaging state ---
  const [messagingBill, setMessagingBill] = useState(null);
  const [showMessageAll, setShowMessageAll] = useState(false);

  // Responsive
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.backgroundColor = "#020617"; // Fallback for the dynamic background

    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const isMobile = windowWidth <= 992;

  // Live real-time synchronized background network fetching engine
  useEffect(() => {
    const fetchPendingBillsFromDatabase = async () => {
      try {
        setIsFetchingBills(true);
        const response = await fetch(`${API_BASE_URL}/receptionist.php?action=GET_PENDING_BILLS`);

        if (!response.ok) {
          throw new Error(`Server returned HTTP network status code ${response.status}`);
        }

        const responseData = await response.json();

        if (responseData.success && Array.isArray(responseData.bills)) {
          setPendingBills(responseData.bills);
        } else {
          console.warn("API parsed payload executed successfully but returned empty or structural failures:", responseData.message);
        }
      } catch (networkFetchError) {
        console.error("Critical failure linking to remote database backend engine:", networkFetchError);
      } finally {
        setIsFetchingBills(false);
      }
    };

    fetchPendingBillsFromDatabase();

    const databaseSynchronizationInterval = setInterval(() => {
      fetchPendingBillsFromDatabase();
    }, 5000);

    return () => clearInterval(databaseSynchronizationInterval);
  }, []);

  function handleGenerateCode() {
    const year = new Date().getFullYear();
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    setUniqueCode(`CDC-${year}-${randomDigits}`);
  }

  const searchDatabase = async (query) => {
    setDbSearchQuery(query);
    if (query.length < 2) {
      setDbSearchResults([]);
      return;
    }
    setIsSearchingDb(true);
    try {
      const response = await fetch(`${API_BASE_URL}/search_patients.php?q=${query}`);
      const data = await response.json();
      setDbSearchResults(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Database search error:', err);
    }
    setIsSearchingDb(false);
  };

  const loadOldPatient = (patient) => {
    setFirstName(patient.first_name || '');
    setLastName(patient.last_name || '');
    setAge(patient.age || '');
    setSex(patient.sex || 'Male');
    setContact(patient.contact || '');
    setEmergencyContact(patient.emergency_contact || '');
    setRelationship(patient.relationship || '');
    setAddress(patient.address || '');
    setUniqueCode(patient.unique_code || '');
    setDbSearchResults([]);
    setDbSearchQuery('');
    setVisitPurpose('Review');
    alert(`File pulled for ${patient.first_name}. You can now queue them for a new consultation.`);
  };

  const printReceipt = (billToPrint) => {
    if (!billToPrint) return;
    const procedures = billToPrint.procedures || [];

    const printContent = `
      <html>
        <head>
          <title>Receipt - Dental Clinic</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; background: white; }
            .receipt-container { max-width: 400px; margin: 0 auto; border: 1px solid #ccc; padding: 20px; border-radius: 8px; }
            .receipt-header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 15px; }
            .receipt-header h2 { margin: 0; color: #0d9488; }
            .receipt-body { margin: 15px 0; }
            .receipt-item { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
            .receipt-total { display: flex; justify-content: space-between; font-weight: bold; font-size: 18px; margin-top: 15px; border-top: 2px solid #333; }
          </style>
        </head>
        <body>
          <div class="receipt-container">
            <div class="receipt-header">
              <h2>🦷  Dental Clinic</h2>
              <p>Receipt for: ${billToPrint.patientName}</p>
            </div>
            <div class="receipt-body">
              ${procedures.map(item => `
                <div class="receipt-item">
                  <span>${item.name}</span>
                  <span>₵${item.price}</span>
                </div>
              `).join('')}
              <div class="receipt-total">
                <span>Total:</span>
                <span>₵${billToPrint.total}</span>
              </div>
            </div>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `;
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
    } else {
      alert('Popup blocked! Please allow popups to print invoices and receipts.');
    }
  };

  const handleProcessBillPayment = async (e) => {
    e.preventDefault();

    if (!selectedBill) {
      alert("No active patient invoice payload has been selected for collection.");
      return;
    }

    const numericPaymentAmount = parseFloat(amountPaidInput);
    if (isNaN(numericPaymentAmount) || numericPaymentAmount <= 0) {
      alert("Please specify a valid numeric currency amount greater than zero.");
      return;
    }

    if (numericPaymentAmount < selectedBill.total) {
      alert(`Insufficient funds. The total calculated billing amount required is ₵${selectedBill.total}. Patient cannot be cleared under partial payment structural terms.`);
      return;
    }

    const paymentTransactionPayload = {
      action: "PROCESS_PAYMENT",
      billId: selectedBill.id,
      patientCode: selectedBill.patientCode,
      totalAmount: selectedBill.total,
      amountPaid: numericPaymentAmount,
      paymentMethod: paymentMethod,
      balanceReturned: numericPaymentAmount - selectedBill.total,
      paymentTimestamp: new Date().toISOString(),
      receptionistUsername: username || "System Reception Desk"
    };

    try {
      const response = await fetch(`${API_BASE_URL}/receptionist.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(paymentTransactionPayload)
      });

      if (!response.ok) {
        throw new Error(`Server network transaction returned status code ${response.status}`);
      }

      const postResult = await response.json();

      if (!postResult.success) {
        throw new Error(postResult.message || "Centralized database rejected or failed to process transaction execution.");
      }

      alert(`Payment of ₵${numericPaymentAmount} successfully committed to the database server. Receipt generated for patient code: ${selectedBill.patientCode}`);

      printReceipt(selectedBill);
      setPendingBills((prevBills) => prevBills.filter((bill) => bill.id !== selectedBill.id));

      setPaymentModalOpen(false);
      setSelectedBill(null);
      setAmountPaidInput("");
      setPaymentMethod('cash');

    } catch (networkProcessingError) {
      console.error("Critical payment interface transmission crash:", networkProcessingError);
      alert(`Transaction aborted! Failed to sync payment to database server. Verify that the host machine is running at ${API_BASE_URL} and firewall configurations allow write access.`);
    }
  };

  const handleRecordExpense = async (e) => {
    e.preventDefault();
    if (!expenseDesc || !expenseCost) return;

    const newExpense = {
      id: Date.now(),
      description: expenseDesc,
      cost: parseFloat(expenseCost),
      mode: expenseMode,
      timestamp: new Date().toISOString()
    };

    setDailyExpenses(prev => [...prev, newExpense]);

    try {
      await fetch(`${API_BASE_URL}/receptionist.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SAVE_EXPENSE',
          ...newExpense
        })
      });
    } catch (err) {
      console.error("Optional database save skipped/failed", err);
    }

    setExpenseDesc('');
    setExpenseCost('');
    setExpenseMode('cash');
  };

  const generatePatientCard = (patientData) => {
    const cardContent = `
      <html>
        <head>
          <title>Patient ID Card</title>
          <style>
            body { font-family: sans-serif; display: flex; justify-content: center; padding: 20px; }
            .card { width: 350px; border: 2px solid #0d9488; padding: 20px; border-radius: 12px; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
            h2 { color: #0d9488; margin-top: 0; }
            p { margin: 8px 0; }
            .code { font-weight: bold; font-family: monospace; font-size: 18px; color: #10b981; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>Patient ID Card</h2>
            <p><strong>Name:</strong> ${patientData.firstName} ${patientData.lastName}</p>
            <p><strong>Age:</strong> ${patientData.age}</p>
            <p><strong>Reference Code:</strong></p>
            <p class="code">${patientData.uniqueCode}</p>
            <p style="font-size: 12px; margin-top: 20px; color: #666;">Present this card at each visit.</p>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `;
    const printWindow = window.open('', '_blank');

    if (printWindow) {
      printWindow.document.write(cardContent);
      printWindow.document.close();
    } else {
      alert('Popup blocked! Please allow popups for this website to generate the patient card.');
    }
  };

  const handleRegisterPatient = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE_URL}/register.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          age,
          sex,
          contact,
          visitPurpose,
          adSource,
          emergencyContact,
          relationship,
          address,
          uniqueCode,
          status: 'Waiting'
        })
      });

      if (!response.ok) {
        throw new Error('Server database error occurred.');
      }

      alert('Patient queued to the Dentist successfully!');

      const printData = { firstName, lastName, age, uniqueCode };

      setFirstName('');
      setLastName('');
      setAge('');
      setContact('');
      setEmergencyContact('');
      setRelationship('');
      setAddress('');
      setUniqueCode('');
      setAdSource('Been Here');

      generatePatientCard(printData);
    } catch (error) {
      console.error(error);
      alert('Registration failed. Ensure the server handles re-queuing duplicate reference codes.');
    }
  };

  const styles = {
    // ── High-End Animated Shell ─────────────────────────────────────────
    wrapper: {
      background: 'linear-gradient(-45deg, #020617, #064e3b, #022c22, #0f172a)',
      backgroundSize: '400% 400%',
      animation: 'gradientShift 15s ease infinite',
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      padding: isMobile ? '16px' : '32px 40px',
      color: '#f8fafc',
    },

    // ── Floating Glass Header ──────────────────────────────────────────
    header: {
      background: 'rgba(15, 23, 42, 0.45)',
      backdropFilter: 'blur(24px) saturate(180%)',
      WebkitBackdropFilter: 'blur(24px) saturate(180%)',
      border: '1px solid rgba(255, 255, 255, 0.08)',
      padding: '16px 28px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderRadius: '20px',
      marginBottom: '32px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.25), inset 0 1px 1px rgba(255,255,255,0.06)',
      animation: 'slideDownFade 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards',
    },
    titleMain: {
      color: '#f8fafc',
      margin: 0,
      fontSize: '17px',
      fontWeight: '700',
      letterSpacing: '0.02em',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
    },

    // ── Main Layout Constraint ───────────────────────────────────────
    container: {
      display: 'flex',
      flexDirection: isMobile ? 'column' : 'row',
      gap: '32px',
      maxWidth: '1500px',
      margin: '0 auto',
      width: '100%',
      alignItems: 'stretch',
    },

    // ── Premium Glassmorphism Cards ───────────────────────────────────
    formCard: {
      flex: '2 1 0',
      background: 'rgba(255, 255, 255, 0.02)',
      border: '1px solid rgba(255, 255, 255, 0.06)',
      borderRadius: '28px',
      padding: isMobile ? '24px 20px' : '40px 44px',
      boxShadow: '0 24px 64px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.08)',
      backdropFilter: 'blur(30px)',
      WebkitBackdropFilter: 'blur(30px)',
      animation: 'slideUpFade 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
    },

    billsCard: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      background: 'rgba(255, 255, 255, 0.02)',
      border: '1px solid rgba(255, 255, 255, 0.06)',
      borderRadius: '28px',
      padding: '32px 28px',
      boxShadow: '0 24px 64px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.08)',
      backdropFilter: 'blur(30px)',
      WebkitBackdropFilter: 'blur(30px)',
      animation: 'slideUpFade 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards',
    },

    sectionHeading: {
      color: '#f8fafc',
      fontSize: '15px',
      fontWeight: '800',
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      marginBottom: '24px',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
    },

    label: {
      color: '#94a3b8',
      fontSize: '11px',
      fontWeight: '600',
      marginBottom: '8px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
    },

    // ── High-End Inputs & Selects ────────────────────────────────────
    input: {
      width: '100%',
      padding: '14px 16px',
      marginBottom: '24px',
      background: 'rgba(0, 0, 0, 0.25)',
      border: '1px solid rgba(255, 255, 255, 0.08)',
      borderRadius: '12px',
      color: '#f8fafc',
      fontSize: '14.5px',
      fontFamily: 'inherit',
      boxSizing: 'border-box',
      outline: 'none',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)',
    },

    select: {
      width: '100%',
      padding: '14px 16px',
      marginBottom: '24px',
      // CRITICAL FIX: Merged color, SVG image, no-repeat, and position into ONE shorthand line
      background: `rgba(0, 0, 0, 0.25) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") no-repeat right 16px center`,
      border: '1px solid rgba(255, 255, 255, 0.08)',
      borderRadius: '12px',
      color: '#f8fafc',
      fontSize: '14.5px',
      fontFamily: 'inherit',
      boxSizing: 'border-box',
      outline: 'none',
      cursor: 'pointer',
      appearance: 'none',
      WebkitAppearance: 'none',
      paddingRight: '44px',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)',
    },

    // ── Glowing Interactive Buttons ──────────────────────────────────
    btnGrey: {
      background: 'rgba(255, 255, 255, 0.05)',
      color: '#e2e8f0',
      padding: '14px 20px',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      borderRadius: '12px',
      cursor: 'pointer',
      fontWeight: '600',
      fontSize: '13.5px',
      fontFamily: 'inherit',
      transition: 'all 0.3s ease',
      letterSpacing: '0.03em',
      backdropFilter: 'blur(10px)',
    },
    btnBlue: {
      background: 'linear-gradient(135deg, #14b8a6 0%, #047857 100%)',
      color: '#fff',
      padding: '14px 32px',
      border: '1px solid rgba(20, 184, 166, 0.4)',
      borderRadius: '12px',
      cursor: 'pointer',
      width: '100%',
      fontWeight: '700',
      fontSize: '14.5px',
      fontFamily: 'inherit',
      letterSpacing: '0.05em',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      boxShadow: '0 8px 24px rgba(4, 120, 87, 0.4), inset 0 1px 1px rgba(255,255,255,0.2)',
    },

    // ── Hover-responsive List Items ───────────────────────────────────
    billItem: {
      background: 'rgba(255, 255, 255, 0.03)',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      borderRadius: '16px',
      padding: '18px 20px',
      marginBottom: '12px',
      cursor: 'pointer',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
  };

  // ─── Floating Glow Handlers for Inputs ────────────
  const onFocus = (e) => {
    e.target.style.borderColor = 'rgba(45, 212, 191, 0.7)';
    e.target.style.boxShadow = '0 0 0 4px rgba(45, 212, 191, 0.15), inset 0 2px 4px rgba(0,0,0,0.3)';
    e.target.style.transform = 'translateY(-2px)';
  };
  const onBlur = (e) => {
    e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)';
    e.target.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.2)';
    e.target.style.transform = 'translateY(0)';
  };
  const onFocusGreen = (e) => {
    e.target.style.borderColor = 'rgba(16, 185, 129, 0.7)';
    e.target.style.boxShadow = '0 0 0 4px rgba(16, 185, 129, 0.15), inset 0 2px 4px rgba(0,0,0,0.3)';
    e.target.style.transform = 'translateY(-2px)';
  };
  const onFocusRed = (e) => {
    e.target.style.borderColor = 'rgba(244, 63, 94, 0.7)';
    e.target.style.boxShadow = '0 0 0 4px rgba(244, 63, 94, 0.15), inset 0 2px 4px rgba(0,0,0,0.3)';
    e.target.style.transform = 'translateY(-2px)';
  };

  return (
    <div style={styles.wrapper}>

      {/* ── Global High-End Animations & CSS Overrides ────────────────────────── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
        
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

        input::placeholder { color: #64748b; font-weight: 400; }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
        select option { background: #0f172a; color: #f8fafc; padding: 10px; }
        
        .bill-item { animation: slideUpFade 0.5s ease-out forwards; opacity: 0; }
        .bill-item:nth-child(1) { animation-delay: 0.1s; }
        .bill-item:nth-child(2) { animation-delay: 0.2s; }
        .bill-item:nth-child(3) { animation-delay: 0.3s; }
        .bill-item:nth-child(4) { animation-delay: 0.4s; }
        .bill-item:nth-child(5) { animation-delay: 0.5s; }

        .bill-item:hover { 
          border-color: rgba(45, 212, 191, 0.5) !important; 
          background: rgba(45, 212, 191, 0.08) !important; 
          transform: translateY(-4px) scale(1.02); 
          box-shadow: 0 12px 24px rgba(0,0,0,0.3);
        }
        .bill-item:hover .bill-amount { color: #34d399 !important; text-shadow: 0 0 12px rgba(52, 211, 153, 0.4); }
        
        .btn-blue:hover { 
          transform: translateY(-3px); 
          box-shadow: 0 12px 32px rgba(4, 120, 87, 0.6), inset 0 1px 1px rgba(255,255,255,0.3);
          background: linear-gradient(135deg, #2dd4bf 0%, #059669 100%);
        }
        .btn-blue:active { transform: translateY(0); }
        
        .btn-grey:hover { 
          background: rgba(255, 255, 255, 0.1) !important; 
          border-color: rgba(255, 255, 255, 0.2) !important; 
          color: #fff !important; 
          transform: translateY(-2px);
        }
        
        .logout-btn:hover { 
          background: rgba(244, 63, 94, 0.15) !important; 
          border-color: rgba(244, 63, 94, 0.4) !important; 
          color: #fda4af !important; 
          transform: translateY(-2px);
        }

        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
      `}</style>

      {/* ── Payment Modal ───────────────────────────────────────────── */}
      {paymentModalOpen && selectedBill && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', padding: '20px' }}>
          <form onSubmit={handleProcessBillPayment} style={{ background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(30px)', WebkitBackdropFilter: 'blur(30px)', padding: '40px', borderRadius: '28px', maxWidth: '560px', width: '100%', border: '1px solid rgba(45,212,191,0.3)', boxShadow: '0 32px 96px rgba(0,0,0,0.8), inset 0 1px 1px rgba(255,255,255,0.1)', animation: 'slideUpFade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards' }}>

            <div style={{ marginBottom: '28px', paddingBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ fontSize: '12px', color: '#2dd4bf', fontWeight: '800', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '8px' }}>Invoice Settlement</div>
              <h2 style={{ color: '#f8fafc', margin: 0, fontSize: '24px', fontWeight: '700', letterSpacing: '-0.02em' }}>{selectedBill.patientName}</h2>
            </div>

            <div style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '20px', marginBottom: '24px', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)' }}>
              <div style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: '700', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '16px' }}>Procedures Rendered</div>
              {(selectedBill?.procedures || []).length > 0 ? (
                selectedBill.procedures.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', color: '#cbd5e1', fontSize: '14.5px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#2dd4bf', display: 'inline-block', flexShrink: 0, boxShadow: '0 0 8px #2dd4bf' }} />
                      {item.name}
                    </span>
                    <span style={{ fontWeight: '600', color: '#f1f5f9' }}>₵{item.price}</span>
                  </div>
                ))
              ) : (
                <p style={{ color: '#64748b', margin: 0, fontSize: '14px', fontStyle: 'italic' }}>No procedures recorded.</p>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(45,212,191,0.2)' }}>
                <span style={{ color: '#94a3b8', fontSize: '13.5px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total Due</span>
                <span style={{ color: '#5eead4', fontSize: '24px', fontWeight: '800', textShadow: '0 0 20px rgba(94, 234, 212, 0.4)' }}>₵{selectedBill.total}</span>
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={styles.label}>💳 Mode of Payment</label>
              <select style={styles.select} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} onFocus={onFocus} onBlur={onBlur}>
                <option value="cash">Cash</option>
                <option value="momo">Momo</option>
              </select>
            </div>

            <div style={{ marginBottom: '32px' }}>
              <label style={styles.label}>💵 Amount Paid by Patient (₵)</label>
              <input type="number" step="0.01" required style={{ ...styles.input, marginBottom: 0, fontSize: '16px', fontWeight: '600' }} value={amountPaidInput} onChange={(e) => setAmountPaidInput(e.target.value)} placeholder={`Minimum ₵${selectedBill.total}`} onFocus={onFocus} onBlur={onBlur} />
            </div>

            <button type="submit" className="btn-blue" style={styles.btnBlue}>✓ Complete &amp; Print Receipt</button>
            <button type="button" className="btn-cancel" onClick={() => { setPaymentModalOpen(false); setSelectedBill(null); setAmountPaidInput(""); }} style={{ marginTop: '12px', width: '100%', padding: '14px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', borderRadius: '12px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '14.5px', fontWeight: '600', transition: 'all 0.3s', backdropFilter: 'blur(10px)' }} onMouseOver={(e) => { e.target.style.background = 'rgba(255,255,255,0.05)'; e.target.style.color = '#fff'; }} onMouseOut={(e) => { e.target.style.background = 'transparent'; e.target.style.color = '#94a3b8'; }}>Cancel</button>
          </form>
        </div>
      )}

      {/* ── Header bar ──────────────────────────────────────────────── */}
      <header style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #2dd4bf, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', boxShadow: '0 8px 20px rgba(16, 185, 129, 0.4), inset 0 2px 4px rgba(255,255,255,0.3)' }}>🩺</div>
          <div>
            <h2 style={styles.titleMain}>Clinika Sync</h2>
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '3px', fontWeight: '500' }}>Receptionist Portal  <span style={{ color: '#2dd4bf' }}>{username}</span></div>
          </div>
        </div>
        <button className="logout-btn" onClick={onLogout} style={{ background: 'rgba(244, 63, 94, 0.1)', color: '#fb7185', padding: '10px 20px', border: '1px solid rgba(244, 63, 94, 0.2)', borderRadius: '10px', cursor: 'pointer', fontWeight: '600', fontSize: '13.5px', fontFamily: 'inherit', transition: 'all 0.3s', letterSpacing: '0.03em' }}>Sign Out</button>
      </header>

      {/* ── Main two-column layout ───────────────────────────────────── */}
      <div style={styles.container}>

        {/* ── LEFT: Registration form ────────────────────────────────── */}
        <div style={styles.formCard}>

          <div style={{ marginBottom: '36px', paddingBottom: '32px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
              <div style={{ width: '4px', height: '22px', borderRadius: '4px', background: 'linear-gradient(180deg, #34d399, #059669)', boxShadow: '0 0 12px rgba(52, 211, 153, 0.6)' }} />
              <h3 style={{ ...styles.sectionHeading, marginBottom: 0, color: '#34d399' }}>Fetch Patient Records</h3>
            </div>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: isSearchingDb ? '#fbbf24' : '#34d399', fontSize: '16px', pointerEvents: 'none', zIndex: 1, transition: 'color 0.3s' }}>🔍</div>
              <input
                type="text"
                placeholder={isSearchingDb ? "Searching database..." : "Search by name or patient ID to re-book..."}
                value={dbSearchQuery}
                onChange={(e) => searchDatabase(e.target.value)}
                style={{ ...styles.input, marginBottom: 0, paddingLeft: '46px', borderColor: isSearchingDb ? 'rgba(251, 191, 36, 0.5)' : 'rgba(52, 211, 153, 0.3)', boxShadow: isSearchingDb ? '0 0 0 4px rgba(251, 191, 36, 0.15), inset 0 2px 4px rgba(0,0,0,0.2)' : 'inset 0 2px 4px rgba(0,0,0,0.2)' }}
                onFocus={onFocusGreen} onBlur={onBlur}
              />
              {dbSearchResults.length > 0 && (
                <div style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', maxHeight: '260px', overflowY: 'auto', zIndex: 20, boxShadow: '0 24px 64px rgba(0,0,0,0.6)' }}>
                  {dbSearchResults.map((patient, idx) => (
                    <div key={idx} onClick={() => loadOldPatient(patient)}
                      style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer', color: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.2s' }}
                      onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(52, 211, 153, 0.1)'; e.currentTarget.style.paddingLeft = '24px'; }}
                      onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.paddingLeft = '20px'; }}>
                      <span style={{ fontWeight: '600', fontSize: '14.5px' }}>{patient.first_name} {patient.last_name}</span>
                      <span style={{ color: '#2dd4bf', fontSize: '12px', fontFamily: 'monospace', background: 'rgba(45,212,191,0.15)', padding: '4px 10px', borderRadius: '8px', border: '1px solid rgba(45,212,191,0.2)' }}>{patient.unique_code}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
            <div style={{ width: '4px', height: '22px', borderRadius: '4px', background: 'linear-gradient(180deg, #2dd4bf, #0d9488)', boxShadow: '0 0 12px rgba(45, 212, 191, 0.6)' }} />
            <h3 style={{ ...styles.sectionHeading, marginBottom: 0 }}>Patient Registration &amp; Queuing</h3>
          </div>

          <form onSubmit={handleRegisterPatient}>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '20px' }}>
              <div>
                <label style={styles.label}><span>👤</span> First Name</label>
                <input type="text" required style={styles.input} value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="e.g. John" onFocus={onFocus} onBlur={onBlur} />
              </div>
              <div>
                <label style={styles.label}><span>👤</span> Last Name</label>
                <input type="text" required style={styles.input} value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="e.g. Doe" onFocus={onFocus} onBlur={onBlur} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '20px' }}>
              <div>
                <label style={styles.label}><span>🎂</span> Age (Years)</label>
                <input type="number" required style={styles.input} value={age} onChange={(e) => setAge(e.target.value)} placeholder="e.g. 30" onFocus={onFocus} onBlur={onBlur} />
              </div>
              <div>
                <label style={styles.label}><span>⚧</span> Biological Sex</label>
                <select style={styles.select} value={sex} onChange={(e) => setSex(e.target.value)} onFocus={onFocus} onBlur={onBlur}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '20px' }}>
              <div>
                <label style={styles.label}><span>📞</span> Contact Number</label>
                <input type="tel" required style={styles.input} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="0XX XXX XXXX" onFocus={onFocus} onBlur={onBlur} />
              </div>
              <div>
                <label style={styles.label}><span>📋</span> Attendance Type</label>
                <select style={styles.select} value={visitPurpose} onChange={(e) => setVisitPurpose(e.target.value)} onFocus={onFocus} onBlur={onBlur}>
                  <option value="Consultation">Consultation</option>
                  <option value="Review">Review</option>
                  <option value="Continuation of Treatment">Continuation of Treatment</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '20px' }}>
              <div>
                <label style={styles.label}><span>📢</span> How Did You Hear About Us?</label>
                <select style={styles.select} value={adSource} onChange={(e) => setAdSource(e.target.value)} onFocus={onFocus} onBlur={onBlur}>
                  <option value="Been Here">Been Here Before</option>
                  <option value="Google Map">Google Map</option>
                  <option value="Radio">Radio</option>
                  <option value="Television">Television</option>
                  <option value="Referral">Referral</option>
                </select>
              </div>
              <div />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', margin: '12px 0 28px', opacity: 0.7 }}>
              <div style={{ flex: 1, height: '1px', background: 'linear-gradient(90deg, rgba(255,255,255,0.2), transparent)' }} />
              <span style={{ fontSize: '10.5px', color: '#cbd5e1', fontWeight: '700', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Emergency Details</span>
              <div style={{ flex: 1, height: '1px', background: 'linear-gradient(270deg, rgba(255,255,255,0.2), transparent)' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '20px' }}>
              <div>
                <label style={styles.label}><span>🆘</span> Emergency Contact</label>
                <input type="tel" required style={styles.input} value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} placeholder="0XX XXX XXXX(Relationship with Patient)" onFocus={onFocus} onBlur={onBlur} />
              </div>
              <div>
                <label style={styles.label}><span>🤝</span> Relationship</label>
                <input type="text" required style={styles.input} value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="e.g. Spouse, Parent" onFocus={onFocus} onBlur={onBlur} />
              </div>
            </div>

            <div>
              <label style={styles.label}><span>🏠</span> Residential Address</label>
              <input type="text" required style={styles.input} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street name, City / District" onFocus={onFocus} onBlur={onBlur} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', margin: '12px 0 28px', opacity: 0.7 }}>
              <div style={{ flex: 1, height: '1px', background: 'linear-gradient(90deg, rgba(255,255,255,0.2), transparent)' }} />
              <span style={{ fontSize: '10.5px', color: '#cbd5e1', fontWeight: '700', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Access Key</span>
              <div style={{ flex: 1, height: '1px', background: 'linear-gradient(270deg, rgba(255,255,255,0.2), transparent)' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: 'flex-end', gap: '20px' }}>
              <div style={{ flex: 1 }}>
                <label style={styles.label}><span>🔑</span> System Access Key</label>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <input type="text" readOnly style={{ ...styles.input, marginBottom: 0, flex: 1, borderColor: uniqueCode ? 'rgba(45,212,191,0.6)' : 'rgba(255,255,255,0.08)', color: uniqueCode ? '#5eead4' : '#94a3b8', fontWeight: uniqueCode ? '700' : '400', fontFamily: uniqueCode ? 'monospace' : 'inherit', letterSpacing: uniqueCode ? '0.08em' : 'normal', cursor: 'default', background: uniqueCode ? 'rgba(45,212,191,0.05)' : 'rgba(0,0,0,0.25)', boxShadow: uniqueCode ? '0 0 16px rgba(45,212,191,0.2) inset' : 'inset 0 2px 4px rgba(0,0,0,0.2)' }} value={uniqueCode} placeholder="Click Generate →" />
                  <button type="button" className="btn-grey" onClick={handleGenerateCode} style={{ ...styles.btnGrey, whiteSpace: 'nowrap', height: '49px', flexShrink: 0 }}>⚡ Generate</button>
                </div>
              </div>
              <button type="submit" className="btn-blue" style={{ ...styles.btnBlue, width: isMobile ? '100%' : 'auto', whiteSpace: 'nowrap', marginBottom: 0, height: '49px' }}>
                ➕ Queue Patient
              </button>
            </div>

          </form>
        </div>

        {/* ── RIGHT: Bills & Expenses Side ───────────────────────────── */}
        <div style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', gap: '32px' }}>

          <div style={{ ...styles.billsCard, flex: 1, minHeight: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', paddingBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '4px', height: '22px', borderRadius: '4px', background: 'linear-gradient(180deg, #fbbf24, #d97706)', boxShadow: '0 0 12px rgba(251, 191, 36, 0.5)' }} />
                <h3 style={{ ...styles.sectionHeading, marginBottom: 0, color: '#fbbf24', fontSize: '14.5px' }}>
                  {isFetchingBills ? 'Syncing...' : 'Pending Bills'}
                </h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {pendingBills.length > 0 && (
                  <button
                    type="button"
                    title="Message all patients with pending bills"
                    onClick={() => setShowMessageAll(true)}
                    style={{ background: 'rgba(34,211,238,0.1)', border: '1px solid rgba(34,211,238,0.3)', color: '#22d3ee', fontSize: '11.5px', fontWeight: '800', padding: '6px 14px', borderRadius: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'inherit', transition: 'all 0.3s', boxShadow: '0 4px 12px rgba(34, 211, 238, 0.2)' }}
                    onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(34, 211, 238, 0.2)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                    onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(34, 211, 238, 0.1)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                  >📣 Message All</button>
                )}
                <div style={{ background: pendingBills.length > 0 ? 'rgba(251, 191, 36, 0.15)' : 'rgba(255,255,255,0.05)', color: pendingBills.length > 0 ? '#fbbf24' : '#94a3b8', fontSize: '12.5px', fontWeight: '800', padding: '4px 12px', borderRadius: '20px', border: `1px solid ${pendingBills.length > 0 ? 'rgba(251, 191, 36, 0.4)' : 'rgba(255,255,255,0.1)'}`, minWidth: '32px', textAlign: 'center', animation: pendingBills.length > 0 ? 'pulseAlert 2s infinite' : 'none' }}>
                  {isFetchingBills ? '···' : pendingBills.length}
                </div>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '8px' }}>
              {pendingBills.length > 0 ? (
                pendingBills.map((bill, idx) => (
                  <div key={idx} className="bill-item" onClick={() => { setSelectedBill(bill); setPaymentModalOpen(true); }} style={styles.billItem}>
                    <div>
                      <p style={{ margin: 0, fontWeight: '700', color: '#f8fafc', fontSize: '15px', letterSpacing: '-0.01em' }}>{bill.patientName}</p>
                      <p style={{ margin: '6px 0 0', color: '#94a3b8', fontSize: '11.5px', fontFamily: 'monospace', letterSpacing: '0.05em' }}>{bill.patientCode || 'No Code'}</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <button type="button" title="Send SMS to patient" onClick={(e) => { e.stopPropagation(); setMessagingBill(bill); }} style={{ background: 'rgba(45,212,191,0.1)', border: '1px solid rgba(45,212,191,0.25)', color: '#5eead4', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.3s' }} onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(45,212,191,0.2)'; e.currentTarget.style.transform = 'scale(1.1)'; }} onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(45,212,191,0.1)'; e.currentTarget.style.transform = 'scale(1)'; }}>📱</button>
                      <div style={{ textAlign: 'right' }}>
                        <p className="bill-amount" style={{ margin: 0, color: '#34d399', fontWeight: '800', fontSize: '16px', transition: 'all 0.3s' }}>₵{bill.total}</p>
                        <p style={{ margin: '4px 0 0', fontSize: '10.5px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tap to settle</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', padding: '60px 20px', animation: 'slideUpFade 0.6s ease forwards' }}>
                  <div style={{ fontSize: '42px', marginBottom: '16px', opacity: 0.2, filter: 'grayscale(100%)' }}>📭</div>
                  <p style={{ color: '#64748b', fontSize: '14.5px', margin: 0, lineHeight: '1.6', fontWeight: '500' }}>No pending bills on the network right now.</p>
                </div>
              )}
            </div>
          </div>

          <div style={{ ...styles.billsCard, flexShrink: 0, padding: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px', paddingBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ width: '4px', height: '22px', borderRadius: '4px', background: 'linear-gradient(180deg, #fb7185, #e11d48)', boxShadow: '0 0 12px rgba(251, 113, 133, 0.5)' }} />
              <h3 style={{ ...styles.sectionHeading, marginBottom: 0, color: '#fb7185', fontSize: '14.5px' }}>
                Record Daily Expense
              </h3>
            </div>

            <form onSubmit={handleRecordExpense}>
              <div>
                <label style={styles.label}>Expense Description</label>
                <input type="text" required style={{ ...styles.input, marginBottom: '20px' }} value={expenseDesc} onChange={(e) => setExpenseDesc(e.target.value)} placeholder="e.g. Fuel, Stationery" onFocus={onFocusRed} onBlur={onBlur} />
              </div>

              <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
                <div style={{ flex: 1 }}>
                  <label style={styles.label}>Cost (₵)</label>
                  <input type="number" step="0.01" required style={{ ...styles.input, marginBottom: 0 }} value={expenseCost} onChange={(e) => setExpenseCost(e.target.value)} placeholder="0.00" onFocus={onFocusRed} onBlur={onBlur} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.label}>Deduct From</label>
                  <select style={{ ...styles.select, marginBottom: 0 }} value={expenseMode} onChange={(e) => setExpenseMode(e.target.value)} onFocus={onFocusRed} onBlur={onBlur}>
                    <option value="cash">Cash</option>
                    <option value="momo">Momo</option>
                  </select>
                </div>
              </div>

              <button type="submit" className="btn-grey" style={{ ...styles.btnGrey, width: '100%', background: 'rgba(244, 63, 94, 0.1)', color: '#fda4af', borderColor: 'rgba(244, 63, 94, 0.25)', fontWeight: '700', padding: '14px', transition: 'all 0.3s', boxShadow: '0 4px 12px rgba(225, 29, 72, 0.2)' }} onMouseOver={(e) => { e.target.style.background = 'rgba(244, 63, 94, 0.2)'; e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 20px rgba(225, 29, 72, 0.3)'; }} onMouseOut={(e) => { e.target.style.background = 'rgba(244, 63, 94, 0.1)'; e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 4px 12px rgba(225, 29, 72, 0.2)'; }}>
                ➖ Log Expense
              </button>
            </form>

            {dailyExpenses.length > 0 && (
              <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid rgba(255,255,255,0.06)', maxHeight: '120px', overflowY: 'auto' }}>
                {dailyExpenses.map((exp, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#94a3b8', marginBottom: '10px', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <span>{exp.description} <span style={{ fontSize: '10.5px', textTransform: 'uppercase', color: '#64748b', marginLeft: '6px', fontWeight: '700' }}>({exp.mode})</span></span>
                    <span style={{ color: '#fb7185', fontWeight: '700' }}>-₵{exp.cost.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      <PaymentSummaryTab patientsList={pendingBills} dailyExpenses={dailyExpenses} />

      {messagingBill && (
        <MessagePatientModal patient={messagingBill} sender={{ username, role: 'receptionist' }} onClose={() => setMessagingBill(null)} />
      )}

      {showMessageAll && (
        <MessageAllModal
          recipients={pendingBills.map(bill => ({
            name: bill.patientName,
            phone: bill.patientContact || '',
            patientCode: bill.patientCode || '',
          }))}
          sender={{ username, role: 'receptionist' }}
          onClose={() => setShowMessageAll(false)}
        />
      )}
    </div>
  );
};

export default ReceptionistPage;