import React from 'react';

const DentistDashboard = ({ username, onLogout }) => {
  return (
    <div style={{ padding: '40px', fontFamily: 'sans-serif' }}>
      <h1>Dentist & Clinical Dashboard</h1>
      <p>Welcome back, Dr. {username}! Clinical assessments and endodontic records will render here.</p>
      <button onClick={onLogout} style={{ padding: '10px 20px', cursor: 'pointer' }}>Log Out</button>
    </div>
  );
};

export default DentistDashboard;