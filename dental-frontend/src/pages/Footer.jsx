import React from 'react';

const Footer = () => {
    // Automatically grabs the current year from the system clock
    const currentYear = new Date().getFullYear();

    const styles = {
        footerContainer: {
            position: 'absolute',
            bottom: '24px',
            width: '100%',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
            zIndex: 10,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
            pointerEvents: 'none' // Ensures it doesn't block any accidental clicks
        },
        brandText: {
            color: '#7fd9c4',
            fontSize: '12px',
            fontWeight: '600',
            letterSpacing: '1.2px',
            textTransform: 'uppercase',
            opacity: 0.85,
            textShadow: '0 0 10px rgba(127, 217, 196, 0.2)'
        },
        copyrightText: {
            color: 'rgba(240, 253, 250, 0.4)',
            fontSize: '11px',
            letterSpacing: '0.5px'
        }
    };

    return (
        <div style={styles.footerContainer}>
            <div style={styles.brandText}>
                Clinika Sync <span style={{ opacity: 0.4, margin: '0 4px' }}>|</span> Core Engine
            </div>
            <div style={styles.copyrightText}>
                &copy; {currentYear} All rights reserved.
            </div>
        </div>
    );
};

export default Footer;