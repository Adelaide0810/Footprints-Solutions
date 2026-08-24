import React, { useState, useEffect } from 'react';
import API_BASE_URL from '../config'; // Imported configuration to fix network routing

// Central local network IP base configuration matching your ecosystem architecture


const AdminDashboard = ({ username, onLogout }) => {
    const [allPatients, setAllPatients] = useState([]);
    const [serverError, setServerError] = useState(null);
    const [windowWidth, setWindowWidth] = useState(window.innerWidth);

    // --- Expense Log state ---
    const [expenses, setExpenses] = useState([]);
    const [expenseDesc, setExpenseDesc] = useState('');
    const [expenseCost, setExpenseCost] = useState('');
    const [expenseMode, setExpenseMode] = useState('cash');
    const [isSavingExpense, setIsSavingExpense] = useState(false);

    // Core Date logic for Monthly Accumulation
    const currentDate = new Date();
    const currentMonthPrefix = currentDate.toISOString().slice(0, 7);
    const displayMonth = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

    const loadDashboardData = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/receptionist.php?action=GET_PAID_BILLS`);
            if (!response.ok) throw new Error(`HTTP server error status code: ${response.status}`);
            const responseData = await response.json();
            let records = [];
            if (responseData && responseData.success && Array.isArray(responseData.bills)) {
                records = responseData.bills;
            } else if (Array.isArray(responseData)) {
                records = responseData;
            } else if (responseData && typeof responseData === 'object') {
                records = responseData.bills || responseData.data || [];
            }
            setAllPatients(records);
            setServerError(null);
        } catch (err) {
            console.error("Network dashboard fetch intercepted:", err.message);
            setServerError("Offline Mode - Terminal access restricted across terminals");
        }
    };

    const loadExpenseData = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/receptionist.php?action=GET_EXPENSES`, { mode: 'cors' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (data.success && Array.isArray(data.expenses)) {
                setExpenses(data.expenses);
            }
        } catch (err) {
            console.error("Expense fetch error:", err.message);
        }
    };

    const handleAddExpense = async (e) => {
        e.preventDefault();
        if (!expenseDesc.trim() || !expenseCost) return;
        const newExpense = {
            id: Date.now(),
            description: expenseDesc.trim(),
            cost: parseFloat(expenseCost),
            mode: expenseMode,
            timestamp: new Date().toISOString()
        };
        setIsSavingExpense(true);
        try {
            const response = await fetch(`${API_BASE_URL}/receptionist.php`, {
                method: 'POST',
                mode: 'cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'SAVE_EXPENSE',
                    ...newExpense,
                    loggedBy: username || 'Admin',
                    loggedByRole: 'admin'
                })
            });
            if (!response.ok) throw new Error(`Server returned HTTP ${response.status}`);
            const result = await response.json();
            if (!result.success) throw new Error(result.message || 'Server rejected the expense entry.');
            await loadExpenseData();
            setExpenseDesc('');
            setExpenseCost('');
            setExpenseMode('cash');
        } catch (err) {
            console.error("Failed to save expense:", err);
            alert(`Failed to log expense. It was NOT saved.\n\nReason: ${err.message}`);
        } finally {
            setIsSavingExpense(false);
        }
    };

    useEffect(() => {
        loadDashboardData();
        loadExpenseData();
        const pollingInterval = setInterval(() => {
            loadDashboardData();
            loadExpenseData();
        }, 5000);
        const handleResize = () => setWindowWidth(window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => {
            clearInterval(pollingInterval);
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    // Breakpoint conditions mapping
    const isMobile = windowWidth <= 768;
    const isTablet = windowWidth > 768 && windowWidth <= 1024;

    // ── Filter array to show records matching THIS MONTH ──
    const monthlyPatients = allPatients.filter(p => {
        const dateStr = p.paymentTimestamp || p.date || p.created_at;
        if (!dateStr) return false;
        // Check if the record starts with "YYYY-MM"
        return dateStr.startsWith(currentMonthPrefix);
    });

    // Reduce logic extracting structural pricing values accurately for the MONTH
    const totalMonthlyRevenue = monthlyPatients.reduce((sum, p) => {
        const val = p.totalAmount !== undefined ? p.totalAmount : (p.total || p.cost || 0);
        return sum + Number(val);
    }, 0);

    // Split totals by payment method for the cash vs momo breakdown cards
    const cashPatients = monthlyPatients.filter(p => (p.paymentMethod || '').toLowerCase() === 'cash');
    const momoPatients = monthlyPatients.filter(p => (p.paymentMethod || '').toLowerCase() === 'momo');

    const totalCashRevenue = cashPatients.reduce((sum, p) => {
        const val = p.totalAmount !== undefined ? p.totalAmount : (p.total || p.cost || 0);
        return sum + Number(val);
    }, 0);

    const totalMomoRevenue = momoPatients.reduce((sum, p) => {
        const val = p.totalAmount !== undefined ? p.totalAmount : (p.total || p.cost || 0);
        return sum + Number(val);
    }, 0);

    // Filter expenses to this month and calculate total
    const monthlyExpenses = expenses.filter(exp => (exp.createdAt || '').startsWith(currentMonthPrefix));
    const totalMonthlyExpenses = monthlyExpenses.reduce((sum, exp) => sum + Number(exp.cost || 0), 0);

    // Dynamic style definitions mapping variable states across devices smoothly
    const dynamicStyles = {
        pageContainer: {
            ...styles.pageContainer,
            padding: isMobile ? '16px' : isTablet ? '28px' : '40px'
        },
        header: {
            ...styles.header,
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'stretch' : 'center',
            gap: isMobile ? '16px' : '20px',
            marginBottom: isMobile ? '24px' : '40px'
        },
        headerActions: {
            display: 'flex',
            flexDirection: isMobile ? 'column-reverse' : 'row',
            alignItems: isMobile ? 'stretch' : 'center',
            gap: isMobile ? '12px' : '20px'
        },
        title: {
            ...styles.title,
            fontSize: isMobile ? '20px' : '24px',
            textAlign: isMobile ? 'center' : 'left'
        },
        subtitle: {
            ...styles.subtitle,
            textAlign: isMobile ? 'center' : 'left'
        },
        statsCard: {
            ...styles.statsCard,
            padding: isMobile ? '20px' : '24px',
            marginBottom: isMobile ? '20px' : '30px',
            textAlign: isMobile ? 'center' : 'left'
        },
        revenueAmount: {
            ...styles.revenueAmount,
            fontSize: isMobile ? '28px' : '32px'
        }
    };

    return (
        <div style={dynamicStyles.pageContainer}>
            <header style={dynamicStyles.header}>
                <div>
                    <h1 style={dynamicStyles.title}>Clinic Administration Dashboard</h1>
                    <p style={dynamicStyles.subtitle}>Welcome back, {username || 'Admin Access'}</p>
                </div>
                <div style={dynamicStyles.headerActions}>
                    {serverError && <span style={styles.errorIndicator}>{serverError}</span>}
                    <button onClick={onLogout} style={styles.logoutBtn}>Sign Out</button>
                </div>
            </header>

            <div style={dynamicStyles.statsCard}>
                <h3 style={styles.statsLabel}>Total Revenue Tracked This Month ({displayMonth})</h3>
                <div style={dynamicStyles.revenueAmount}>₵{totalMonthlyRevenue.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</div>
            </div>

            {/* Cash vs Momo breakdown cards */}
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '16px', marginBottom: isMobile ? '20px' : '30px' }}>
                <div style={{ ...styles.statsCard, flex: 1, padding: isMobile ? '20px' : '24px', borderLeft: '5px solid #0d9488', textAlign: isMobile ? 'center' : 'left' }}>
                    <h3 style={styles.statsLabel}>💵 Cash Payments This Month</h3>
                    <div style={{ ...dynamicStyles.revenueAmount, color: '#0d9488' }}>
                        ₵{totalCashRevenue.toLocaleString('en-GH', { minimumFractionDigits: 2 })}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>{cashPatients.length} transaction{cashPatients.length !== 1 ? 's' : ''}</div>
                </div>
                <div style={{ ...styles.statsCard, flex: 1, padding: isMobile ? '20px' : '24px', borderLeft: '5px solid #f59e0b', textAlign: isMobile ? 'center' : 'left' }}>
                    <h3 style={styles.statsLabel}>📱 Momo Payments This Month</h3>
                    <div style={{ ...dynamicStyles.revenueAmount, color: '#d97706' }}>
                        ₵{totalMomoRevenue.toLocaleString('en-GH', { minimumFractionDigits: 2 })}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>{momoPatients.length} transaction{momoPatients.length !== 1 ? 's' : ''}</div>
                </div>
            </div>

            {/* ── Expense Log Section ─────────────────────────────────────── */}
            <div style={{ ...styles.tableContainer, marginBottom: isMobile ? '20px' : '30px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                    <h3 style={{ ...styles.statsLabel, color: '#1e293b', marginBottom: 0, fontSize: '13px' }}>
                        Expense Log ({displayMonth})
                    </h3>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#dc2626', background: '#fef2f2', padding: '6px 14px', borderRadius: '20px', border: '1px solid #fecaca' }}>
                        − ₵{totalMonthlyExpenses.toLocaleString('en-GH', { minimumFractionDigits: 2 })} this month
                    </div>
                </div>

                {/* Quick-add expense form */}
                <form onSubmit={handleAddExpense} style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '10px', marginBottom: '24px', padding: '16px', background: '#fef9f9', borderRadius: '10px', border: '1px solid #fee2e2' }}>
                    <input
                        type="text" required
                        placeholder="Description e.g. Fuel, Stationery, Repairs"
                        value={expenseDesc}
                        onChange={(e) => setExpenseDesc(e.target.value)}
                        style={{ flex: 2, padding: '10px 14px', borderRadius: '8px', border: '1px solid #fca5a5', fontSize: '13px', outline: 'none', fontFamily: 'inherit', background: '#fff' }}
                    />
                    <input
                        type="number" step="0.01" required min="0.01"
                        placeholder="Amount (₵)"
                        value={expenseCost}
                        onChange={(e) => setExpenseCost(e.target.value)}
                        style={{ flex: 1, padding: '10px 14px', borderRadius: '8px', border: '1px solid #fca5a5', fontSize: '13px', outline: 'none', fontFamily: 'inherit', background: '#fff' }}
                    />
                    <select
                        value={expenseMode}
                        onChange={(e) => setExpenseMode(e.target.value)}
                        style={{ flex: 1, padding: '10px 14px', borderRadius: '8px', border: '1px solid #fca5a5', fontSize: '13px', outline: 'none', fontFamily: 'inherit', background: '#fff', cursor: 'pointer' }}
                    >
                        <option value="cash">💵 Cash</option>
                        <option value="momo">📱 Momo</option>
                    </select>
                    <button
                        type="submit" disabled={isSavingExpense}
                        style={{ padding: '10px 20px', background: isSavingExpense ? '#fca5a5' : '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', cursor: isSavingExpense ? 'not-allowed' : 'pointer', fontWeight: '700', fontSize: '13px', whiteSpace: 'nowrap', fontFamily: 'inherit', transition: 'background 0.2s' }}
                    >
                        {isSavingExpense ? 'Saving…' : '➖ Log Expense'}
                    </button>
                </form>

                {/* Expense list */}
                {monthlyExpenses.length === 0 ? (
                    <div style={{ ...styles.emptyMobileState }}>
                        No expenses logged for {displayMonth} yet.
                    </div>
                ) : isMobile ? (
                    <div style={styles.mobileCardContainer}>
                        {monthlyExpenses.map((exp, idx) => (
                            <div key={exp.id || idx} style={{ ...styles.mobileCard, padding: '14px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <div style={{ fontWeight: '700', color: '#1f2937', fontSize: '14px' }}>{exp.description}</div>
                                        <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '3px' }}>
                                            {exp.loggedBy || 'Unknown'} · {new Date(exp.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                                        </div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontWeight: '700', color: '#dc2626', fontSize: '14px' }}>−₵{Number(exp.cost).toFixed(2)}</div>
                                        <div style={{ fontSize: '10px', color: '#9ca3af', textTransform: 'uppercase', marginTop: '2px' }}>{exp.paymentMethod}</div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>Date</th>
                                    <th style={styles.th}>Description</th>
                                    <th style={styles.th}>Logged By</th>
                                    <th style={styles.th}>Role</th>
                                    <th style={styles.th}>Paid From</th>
                                    <th style={styles.th}>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {monthlyExpenses.map((exp, idx) => (
                                    <tr key={exp.id || idx} style={styles.tableRow}>
                                        <td style={{ ...styles.td, fontSize: '12px', color: '#64748b' }}>
                                            {new Date(exp.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </td>
                                        <td style={{ ...styles.td, fontWeight: '600', color: '#1e293b' }}>{exp.description}</td>
                                        <td style={styles.td}>{exp.loggedBy || 'Unknown'}</td>
                                        <td style={styles.td}>
                                            <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '20px', fontWeight: '600', background: exp.loggedByRole === 'admin' ? 'rgba(124,58,237,0.1)' : 'rgba(16,185,129,0.1)', color: exp.loggedByRole === 'admin' ? '#7c3aed' : '#059669', textTransform: 'capitalize' }}>
                                                {exp.loggedByRole || 'staff'}
                                            </span>
                                        </td>
                                        <td style={styles.td}>
                                            {(exp.paymentMethod || '').toLowerCase() === 'momo'
                                                ? <span style={{ backgroundColor: '#fef3c7', color: '#d97706', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>📱 Momo</span>
                                                : <span style={{ backgroundColor: '#ccfbf1', color: '#0d9488', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>💵 Cash</span>
                                            }
                                        </td>
                                        <td style={{ ...styles.td, fontWeight: '700', color: '#dc2626' }}>−₵{Number(exp.cost).toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* ── Patient Receipts Table ───────────────────────────────────── */}
            <div style={styles.tableContainer}>
                <h3 style={{ ...styles.statsLabel, color: '#1e293b', marginBottom: '20px', fontSize: '13px' }}>
                    Completed Patient Receipts ({displayMonth})
                </h3>

                {isMobile ? (
                    /* Mobile View Layout: Restructured into clean, comprehensive UI Cards */
                    <div style={styles.mobileCardContainer}>
                        {monthlyPatients.length === 0 ? (
                            <div style={styles.emptyMobileState}>
                                No completed transactional logs registered on the network ledger this month.
                            </div>
                        ) : (
                            monthlyPatients.map((p, idx) => (
                                <div key={p.id || idx} style={styles.mobileCard}>
                                    <div style={styles.mobileCardHeader}>
                                        <div>
                                            <div style={styles.mobilePatientName}>{p.patientName || 'Walk-in Patient'}</div>
                                            <div style={styles.mobilePatientCode}>{p.patientCode || 'No Ref'}</div>
                                        </div>
                                        <div style={styles.mobilePatientCost}>
                                            ₵{Number(p.totalAmount !== undefined ? p.totalAmount : (p.total || 0)).toFixed(2)}
                                        </div>
                                    </div>
                                    <div style={styles.mobileCardBody}>
                                        <div style={styles.mobileDetailRow}>
                                            <span style={styles.mobileDetailLabel}>Procedures:</span>
                                            <span style={styles.mobileDetailValue}>
                                                {Array.isArray(p.procedures) && p.procedures.length > 0
                                                    ? p.procedures.map(proc => proc.name || proc).join(', ')
                                                    : (p.procedure || 'General Dental Submissions')}
                                            </span>
                                        </div>
                                        <div style={styles.mobileDetailRow}>
                                            <span style={styles.mobileDetailLabel}>Collected By:</span>
                                            <span style={styles.mobileDetailValue}>{p.receptionistUsername || 'System Operator'}</span>
                                        </div>
                                        <div style={styles.mobileDetailRow}>
                                            <span style={styles.mobileDetailLabel}>Date:</span>
                                            <span style={styles.mobileDetailValue}>
                                                {new Date(p.paymentTimestamp || p.date || p.created_at).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <div style={styles.mobileDetailRow}>
                                            <span style={styles.mobileDetailLabel}>Mode of Payment:</span>
                                            <span style={styles.mobileDetailValue}>
                                                {(p.paymentMethod || '').toLowerCase() === 'momo'
                                                    ? <span style={{ backgroundColor: '#fef3c7', color: '#d97706', padding: '2px 8px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>📱 Momo</span>
                                                    : <span style={{ backgroundColor: '#ccfbf1', color: '#0d9488', padding: '2px 8px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>💵 Cash</span>
                                                }
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                ) : (
                    /* Large and Medium View Layout: Elegant, high-density transactional table */
                    <div style={{ overflowX: 'auto' }}>
                        <table style={styles.table}>
                            <thead>
                                <tr style={styles.tableHeader}>
                                    <th style={styles.th}>Date Paid</th>
                                    <th style={styles.th}>Patient Reference</th>
                                    <th style={styles.th}>Procedures Rendered</th>
                                    <th style={styles.th}>Collected By</th>
                                    <th style={styles.th}>Mode of Payment</th>
                                    <th style={styles.th}>Settled Cost</th>
                                </tr>
                            </thead>
                            <tbody>
                                {monthlyPatients.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" style={{ ...styles.td, textAlign: 'center', color: '#64748b', fontStyle: 'italic', padding: '32px' }}>
                                            No completed transactional logs registered on the network ledger this month.
                                        </td>
                                    </tr>
                                ) : (
                                    monthlyPatients.map((p, idx) => (
                                        <tr key={p.id || idx} style={styles.tableRow}>
                                            <td style={{ ...styles.td, fontSize: '12px', color: '#64748b' }}>
                                                {new Date(p.paymentTimestamp || p.date || p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                                            </td>
                                            <td style={styles.td}>
                                                <div style={{ fontWeight: '600', color: '#1e293b' }}>{p.patientName || 'Walk-in Patient'}</div>
                                                <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace', marginTop: '2px' }}>{p.patientCode || 'No Ref'}</div>
                                            </td>
                                            <td style={styles.td}>
                                                {Array.isArray(p.procedures) && p.procedures.length > 0
                                                    ? p.procedures.map(proc => proc.name || proc).join(', ')
                                                    : (p.procedure || 'General Dental Submissions')}
                                            </td>
                                            <td style={styles.td}>{p.receptionistUsername || 'System Operator'}</td>
                                            <td style={styles.td}>
                                                {(p.paymentMethod || '').toLowerCase() === 'momo'
                                                    ? <span style={{ backgroundColor: '#fef3c7', color: '#d97706', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>📱 Momo</span>
                                                    : <span style={{ backgroundColor: '#ccfbf1', color: '#0d9488', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>💵 Cash</span>
                                                }
                                            </td>
                                            <td style={{ ...styles.td, fontWeight: '700', color: '#16a34a' }}>₵{Number(p.totalAmount !== undefined ? p.totalAmount : (p.total || 0)).toFixed(2)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

const styles = {
    pageContainer: {
        boxSizing: 'border-box',
        margin: '0',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        backgroundColor: '#042a1f',
        minHeight: '100vh'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between'
    },
    title: { color: '#f0fdf9', margin: 0, fontWeight: '700', letterSpacing: '-0.01em' },
    subtitle: { color: '#bfe9d9', marginTop: '6px', fontSize: '14px' },
    errorIndicator: {
        backgroundColor: '#fee2e2',
        color: '#dc2626',
        padding: '10px 14px',
        borderRadius: '8px',
        fontSize: '12px',
        fontWeight: '500',
        border: '1px solid #fca5a5',
        textAlign: 'center'
    },
    logoutBtn: {
        padding: '12px 20px',
        backgroundColor: '#0f3a2c',
        color: 'white',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        fontWeight: '500',
        fontSize: '14px',
        transition: 'background-color 0.2s',
        textAlign: 'center'
    },
    statsCard: {
        background: '#ffffff',
        borderRadius: '12px',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        borderLeft: '4px solid #0d9488',
        border: '1px solid #e2e8f0',
        borderLeftWidth: '5px'
    },
    statsLabel: { color: '#64748b', margin: '0 0 8px 0', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '0.05em', fontWeight: '600' },
    revenueAmount: { color: '#0f172a', fontWeight: '800', letterSpacing: '-0.02em' },
    tableContainer: {
        background: '#ffffff',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        border: '1px solid #d1f5e8'
    },
    table: { width: '100%', borderCollapse: 'collapse' },
    th: { textAlign: 'left', padding: '14px 16px', color: '#475569', borderBottom: '1px solid #e2e8f0', fontSize: '13px', fontWeight: '600', backgroundColor: '#f8fafc' },
    td: { padding: '14px 16px', borderBottom: '1px solid #f1f5f9', color: '#334155', fontSize: '14px' },
    tableRow: { transition: 'background-color 0.2s' },

    mobileCardContainer: {
        display: 'flex',
        flexDirection: 'column',
        gap: '14px'
    },
    mobileCard: {
        background: '#f8fafc',
        borderRadius: '10px',
        padding: '16px',
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
    },
    mobileCardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderBottom: '1px dashed #e2e8f0',
        paddingBottom: '10px'
    },
    mobilePatientName: {
        fontWeight: '700',
        color: '#1f2937',
        fontSize: '15px'
    },
    mobilePatientCode: {
        fontSize: '11px',
        color: '#6b7280',
        fontFamily: 'monospace',
        marginTop: '2px'
    },
    mobilePatientCost: {
        fontWeight: '700',
        color: '#16a34a',
        fontSize: '16px',
        backgroundColor: '#f0fdf4',
        padding: '4px 10px',
        borderRadius: '6px',
        border: '1px solid #bbf7d0'
    },
    mobileCardBody: {
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
    },
    mobileDetailRow: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '13px',
        lineHeight: '1.4'
    },
    mobileDetailLabel: {
        color: '#6b7280',
        fontWeight: '500'
    },
    mobileDetailValue: {
        color: '#374151',
        fontWeight: '600',
        textAlign: 'right',
        maxWidth: '65%'
    },
    emptyMobileState: {
        textAlign: 'center',
        color: '#64748b',
        fontStyle: 'italic',
        padding: '24px 12px',
        fontSize: '13px',
        lineHeight: '1.5'
    }
};

export default AdminDashboard;