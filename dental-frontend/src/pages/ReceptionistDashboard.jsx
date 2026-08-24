import React from 'react';

const ReceptionistDashboard = ({ username, onLogout }) => {
  return (
    <div style={{ padding: '40px', fontFamily: 'sans-serif' }}>
      <h1>Receptionist Dashboard</h1>
      <p>Welcome back, {username}! Patient registration and scheduling tools will render here.</p>
      <button onClick={onLogout} style={{ padding: '10px 20px', cursor: 'pointer' }}>Log Out</button>
    </div>
  );
};

export default ReceptionistDashboard;