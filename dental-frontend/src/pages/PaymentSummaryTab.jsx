import React, { useState, useEffect } from 'react';
import API_BASE_URL from '../config'; // Imported configuration to fix network routing

// Central local network IP base configuration matching your ecosystem architecture


const PaymentSummaryTab = ({ patientsList, dailyExpenses = [] }) => {
    const [totalRevenue, setTotalRevenue] = useState(0);
    const [networkAlert, setNetworkAlert] = useState(false);

    useEffect(() => {
        const calculateTotalFromDatabaseFiles = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/receptionist.php?action=GET_PAID_BILLS`);
                
                if (!response.ok) {
                    throw new Error(`HTTP Connection issue status: ${response.status}`);
                }
                
                const responseData = await response.json();
                
                let completedBills = [];
                if (responseData && responseData.success && Array.isArray(responseData.bills)) {
                    completedBills = responseData.bills;
                } else if (Array.isArray(responseData)) {
                    completedBills = responseData;
                } else if (responseData && typeof responseData === 'object') {
                    completedBills = responseData.bills || [];
                }
                
                if (Array.isArray(completedBills)) {
                    const today = new Date().toISOString().split('T')[0];
                    
                    const todaysBills = completedBills.filter(bill => {
                        const dateStr = bill.paymentTimestamp || bill.date || bill.created_at;
                        if (!dateStr) return false;
                        return dateStr.split('T')[0] === today;
                    });

                    const revenueSum = todaysBills.reduce((acc, bill) => {
                        const costValue = bill.totalAmount !== undefined ? bill.totalAmount : (bill.total || bill.cost || 0);
                        return acc + (Number(costValue) || 0);
                    }, 0);
                    
                    setTotalRevenue(revenueSum);
                }
                setNetworkAlert(false);
            } catch (err) {
                console.error("Summary widget multi-device bridge blocked:", err.message);
                setNetworkAlert(true);
            }
        };

        calculateTotalFromDatabaseFiles();
        const databasePollSyncInterval = setInterval(calculateTotalFromDatabaseFiles, 5000);
        return () => clearInterval(databasePollSyncInterval);
    }, []);

    // Sum today's expenses from the prop (already filtered to today by ReceptionistPage)
    const totalExpensesToday = dailyExpenses.reduce((acc, exp) => acc + (Number(exp.cost) || 0), 0);
    const netPosition = totalRevenue - totalExpensesToday;
    const isNegative = netPosition < 0;

    return (
        <div style={{
            ...styles.tabContainer,
            borderColor: networkAlert ? '#ef4444' : '#134e3a',
            // Updated to translucent rgba values with backdrop filter blur for a sleek glassmorphism effect
            backgroundColor: networkAlert ? 'rgba(26, 15, 15, 0.65)' : 'rgba(6, 35, 28, 0.65)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            boxShadow: networkAlert
                ? '0 10px 25px -5px rgba(239,68,68,0.25), 0 8px 10px -6px rgba(0,0,0,0.3)'
                : '0 10px 25px -5px rgba(20,184,166,0.18), 0 8px 10px -6px rgba(0,0,0,0.3)',
            minWidth: '160px'
        }}>
            <div style={styles.header}>
                {networkAlert ? '⚠️ Connection Interrupted' : '📊 Today\'s Net'}
            </div>
            <div style={{ ...styles.amount, color: networkAlert ? '#f87171' : isNegative ? '#f87171' : '#2dd4bf' }}>
                ₵ {Math.abs(netPosition).toFixed(2)}{isNegative ? ' ▼' : ''}
            </div>
            {!networkAlert && totalExpensesToday > 0 && (
                <div style={{ fontSize: '10px', color: '#6b8f83', marginTop: '5px', textAlign: 'center', lineHeight: '1.4' }}>
                    Revenue ₵{totalRevenue.toFixed(2)}<br/>
                    Expenses −₵{totalExpensesToday.toFixed(2)}
                </div>
            )}
        </div>
    );
};

const styles = {
    tabContainer: {
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderRadius: '12px',
        padding: '14px 24px',
        boxShadow: '0',
        zIndex: 9999, 
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
    },
    header: {
        fontSize: '11px',
        color: '#5eead4',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        marginBottom: '6px',
        textAlign: 'center',
        fontWeight: '600'
    },
    amount: {
        fontSize: '20px',
        fontWeight: '700',
        letterSpacing: '-0.01em',
        transition: 'color 0.3s ease'
    }
};

export default PaymentSummaryTab;