import React, { useState, useEffect } from "react";
import "./Report.css";
import "./pdf.css";
import DoctorSidebar from "../components/DoctorSidebar";
import api, { sanitizeSpreadsheetRows } from "../../utils/api";
import hospitalLogo from "../../Assets/casesheet_images/hospital-logo.png";
import nabhLogo from "../../Assets/casesheet_images/nabh-logo.png";

import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

import { Bar, Pie } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function DoctorReports() {
  const doctorName = localStorage.getItem("doctorName") || "Doctor";

  const [reports, setReports] = useState({
    totalPatients: 0,
    totalAppointments: 0,
    genderCount: [],
    appointmentStatus: [],
    monthlyAppointments: [],
  });

  useEffect(() => {
    api("/doctor/reports")
      .then((json) => {
        if (json && json.success) setReports(json.data);
        else console.error("Doctor reports error:", json?.message);
      })
      .catch((err) => {
        console.error("Error fetching doctor reports:", err);
      });
  }, []);

  const getGenderValue = (gender) => {
    const item = reports.genderCount.find(
      (g) => g.gender?.toLowerCase() === gender.toLowerCase()
    );
    return item ? Number(item.count) : 0;
  };

  const maleCount   = getGenderValue("Male");
  const femaleCount = getGenderValue("Female");
  const others      = getGenderValue("Others");

  const genderData = {
    labels: ["Male", "Female", "Others"],
    datasets: [
      {
        data: [maleCount, femaleCount, others],
        backgroundColor: ["#3B82F6", "#EC4899", "#8B5CF6"],
      },
    ],
  };

  const patientChartData = {
    labels: ["Patients", "Appointments"],
    datasets: [
      {
        label: "Count",
        data: [reports.totalPatients, reports.totalAppointments],
        backgroundColor: ["#2f8f83", "#F59E0B"],
        borderWidth: 1,
      },
    ],
  };

  const statusData = {
    labels: reports.appointmentStatus.map((item) => item.status || "Unknown"),
    datasets: [
      {
        label: "Appointment Status",
        data: reports.appointmentStatus.map((item) => Number(item.count)),
        backgroundColor: ["#10B981", "#F59E0B", "#EF4444", "#6366F1"],
      },
    ],
  };

  const monthlyData = {
    labels: reports.monthlyAppointments.map((item) => `Month ${item.month}`),
    datasets: [
      {
        label: "Monthly Appointments",
        data: reports.monthlyAppointments.map((item) => Number(item.count)),
        backgroundColor: "#2f8f83",
      },
    ],
  };

  const downloadExcel = () => {
    const reportData = [
      {
        Doctor: doctorName,
        TotalPatients: reports.totalPatients,
        TotalAppointments: reports.totalAppointments,
        Male: maleCount,
        Female: femaleCount,
        Others: others,
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sanitizeSpreadsheetRows(reportData));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Doctor Report");
    XLSX.writeFile(workbook, "Doctor_Report.xlsx");
  };

  const downloadPDF = async () => {
    const element = document.getElementById("doctor-pdf-content");
    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = 210;
    const pageHeight = 297;
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;
    pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save("Doctor_Report.pdf");
  };

  return (
    <div className="layout">
      <DoctorSidebar />

      <div className="dashboard">
        <h1 className="page-title">Doctor Reports – {doctorName}</h1>

        <div className="filters-section">
          <button className="excel-btn" onClick={downloadExcel}>
            Download Excel
          </button>
          <button className="pdf-btn" onClick={downloadPDF}>
            Download PDF
          </button>
        </div>

        <div className="summary-cards">
          <div className="summary-card">
            <h3>Total Patients</h3>
            <p>{reports.totalPatients}</p>
          </div>
          <div className="summary-card">
            <h3>Total Appointments</h3>
            <p>{reports.totalAppointments}</p>
          </div>
          <div className="summary-card">
            <h3>Gender Records</h3>
            <p>{maleCount + femaleCount + others}</p>
          </div>
        </div>

        <div className="report-cards-grid">
          <div className="report-card">
            <h2>Patients &amp; Appointments</h2>
            <div className="graph-box">
              <Bar data={patientChartData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>

          <div className="report-card">
            <h2>Appointment Status</h2>
            <div className="graph-box">
              <Pie data={statusData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>

          <div className="report-card">
            <h2>Gender Based</h2>
            <div className="graph-box">
              <Pie data={genderData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>

          <div className="report-card">
            <h2>Monthly Appointments</h2>
            <div className="graph-box">
              <Bar data={monthlyData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>
        </div>
      </div>

      {/* Hidden, fully-styled layout captured by html2canvas for the PDF export —
          Chart.js canvases don't rasterize reliably, so this mirrors the on-screen
          numbers in a print-friendly layout instead of screenshotting the charts. */}
      <div id="doctor-pdf-content" style={{ position: "absolute", left: "-9999px", top: 0 }}>
        <div className="pdf-container">
          <div className="pdf-header-row">
            <img src={hospitalLogo} alt="SRM Hospital Logo" className="pdf-logo" />
            <div className="pdf-hospital-text">
              <h2>TRICHY SRM MEDICAL COLLEGE HOSPITAL AND RESEARCH CENTRE</h2>
              <p>SRM Nagar, Trichy-Chennai Highway, Irungalur, Trichy - 621105</p>
              <p>Contact: 0431 2555555 | Toll Free: 1800 599 1111</p>
            </div>
            <img src={nabhLogo} alt="NABH Accredited" className="pdf-logo" />
          </div>

          <h1 className="pdf-report-title">Doctor Report — {doctorName}</h1>
          <p className="pdf-generated">Generated: {new Date().toLocaleString()}</p>

          <h3 className="pdf-section-title">Summary</h3>
          <div className="pdf-summary-grid">
            <div className="pdf-stat-box"><span>Total Patients</span><strong>{reports.totalPatients}</strong></div>
            <div className="pdf-stat-box"><span>Total Appointments</span><strong>{reports.totalAppointments}</strong></div>
            <div className="pdf-stat-box"><span>Gender Records</span><strong>{maleCount + femaleCount + others}</strong></div>
          </div>

          <h3 className="pdf-section-title">Patient Gender Distribution</h3>
          <table className="pdf-table">
            <thead><tr><th>Male</th><th>Female</th><th>Others</th></tr></thead>
            <tbody><tr><td>{maleCount}</td><td>{femaleCount}</td><td>{others}</td></tr></tbody>
          </table>

          <h3 className="pdf-section-title">Appointment Status</h3>
          <table className="pdf-table">
            <thead>
              <tr>{reports.appointmentStatus.map((s, i) => <th key={i}>{s.status || "Unknown"}</th>)}</tr>
            </thead>
            <tbody>
              <tr>{reports.appointmentStatus.map((s, i) => <td key={i}>{Number(s.count || 0)}</td>)}</tr>
            </tbody>
          </table>

          {reports.monthlyAppointments.length > 0 && (
            <>
              <h3 className="pdf-section-title">Monthly Appointments</h3>
              <table className="pdf-table">
                <thead>
                  <tr>{reports.monthlyAppointments.map((m, i) => <th key={i}>{MONTH_NAMES[m.month - 1] || `Month ${m.month}`}</th>)}</tr>
                </thead>
                <tbody>
                  <tr>{reports.monthlyAppointments.map((m, i) => <td key={i}>{Number(m.count || 0)}</td>)}</tr>
                </tbody>
              </table>
            </>
          )}

          <p className="pdf-footer-note">
            SRM Dental Hospital Management System — this report reflects live data at the time it was generated.
          </p>
        </div>
      </div>
    </div>
  );
}

export default DoctorReports;
