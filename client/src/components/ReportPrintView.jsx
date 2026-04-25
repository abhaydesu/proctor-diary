import React, { useEffect } from 'react';
import './ReportPrintView.css';

const ReportPrintView = ({ form, onBack }) => {
  const d = form?.reportData || {};
  const agenda = d.agenda || [];
  const absentees = d.absentees || [];

  // Automatically trigger print dialog sometimes, but let user click button instead.
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="report-print-overlay">
      <div className="print-controls no-print">
        <button className="btn-secondary" onClick={onBack}>← Back to Dashboard</button>
        <button className="btn-primary" onClick={handlePrint}>🖨️ Print to PDF</button>
      </div>

      <div className="report-page">
        {/* Header Block constraints exactly as the image */}
        <div className="dsi-header">
          <img src="/logo.png" alt="DSI Logo" className="dsi-logo" />
          <div className="dsi-header-text">
            <h1>DAYANANDA SAGAR COLLEGE OF ENGINEERING</h1>
            <p className="subtext-1">(An Autonomous Institute affiliated to Visvesvaraya Technological University (VTU), Belagavi,<br />
            Approved by AICTE and UGC, Accredited by NAAC with 'A' grade & ISO 9001-2015 Certified Institution)</p>
            <p className="subtext-2">Shavige Malleshwara Hills, Kumaraswamy Layout, Bengaluru - 560 111. India</p>
          </div>
        </div>

        <div className="department-title">
          <h2>Department of Information Science and Engineering</h2>
          <p>(Accredited by NBA Tier 1: 2025-2028)</p>
        </div>

        <div className="meeting-titles">
          <h3>MENTOR MEET - {d.semesterType || '----- SEMESTER 2024-2025'}</h3>
          <h4>Mentor Meeting Report – {d.meetingNumber || 'I'}</h4>
        </div>

        <div className="mentor-info-row">
          <div className="bold-label">Mentor Name:{d.mentorName || '___________'}</div>
          <div className="bold-label">Date:{d.date || '___________'}</div>
        </div>

        <div className="meeting-description">
          <p>{d.description || 'The Mentor meeting for students was conducted.'}</p>
        </div>

        <table className="report-table">
          <thead>
            <tr>
              <th style={{ width: '60%' }}>Agenda</th>
              <th>Comments</th>
            </tr>
          </thead>
          <tbody>
            {agenda.map((row, idx) => (
              <tr key={idx}>
                <td>{row.item}</td>
                <td style={{ textAlign: 'center', fontWeight: 'bold' }}>{row.comments}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="absentees-section">
          <h5>Absentees list:</h5>
          <table className="report-table">
            <thead>
              <tr>
                <th style={{ width: '5%' }}>Sl. No</th>
                <th style={{ width: '15%' }}>USN</th>
                <th style={{ width: '30%' }}>NAME</th>
                <th style={{ width: '25%' }}>Remarks</th>
                <th style={{ width: '25%' }}>Action taken</th>
              </tr>
            </thead>
            <tbody>
              {absentees.map((row, idx) => (
                <tr key={idx}>
                  <td><strong>{idx + 1}</strong></td>
                  <td>{row.usn}</td>
                  <td>{row.name}</td>
                  <td>{row.remarks}</td>
                  <td>{row.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="report-page page-break">
        <div className="remarks-section">
          <span className="bold-label">Remarks if any: </span>
          <span>{d.remarks || 'Nil'}</span>
        </div>

        <div className="photo-section">
          <p className="bold-label" style={{ marginBottom: '1rem' }}>Photos of mentor meet conducted:</p>
          <div className="photo-container">
            {d.photoBase64 ? (
              <img src={d.photoBase64} alt="Mentor Meet" />
            ) : (
              <div className="photo-placeholder">No photo uploaded</div>
            )}
          </div>
        </div>

        <div className="signature-section">
          <div className="sig-block">
            <strong>Signature of Mentor</strong>
          </div>
          <div className="sig-block">
            <strong>Signature of Mentor Coordinator</strong>
          </div>
          <div className="sig-block" style={{ textAlign: 'center' }}>
            <strong>Dr. Annapurna P Patil</strong><br />
            <strong>HOD-ISE</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportPrintView;
