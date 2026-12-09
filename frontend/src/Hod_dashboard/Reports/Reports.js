import React, { useEffect, useMemo, useRef, useState } from "react";
import "./Reports.css";
import "./pdf.css";
import Sidebar from "../components/Sidebar";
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

const initialReports = {
  totalPatients: 0,
  totalAppointments: 0,
  totalDoctors: 0,
  genderCount: [],
  appointmentStatus: [],
  doctorSummary: [],
};

function Reports() {
  const [reports, setReports] = useState(initialReports);
  const [selectedDoctor, setSelectedDoctor] = useState("All Doctors");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const downloadRef = useRef(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");
      const json = await api("/hod/reports");
      if (json && json.success) {
        setReports({
          totalPatients:     Number(json.data.totalPatients     || 0),
          totalAppointments: Number(json.data.totalAppointments || 0),
          totalDoctors:      Number(json.data.totalDoctors      || 0),
          genderCount:       Array.isArray(json.data.genderCount)       ? json.data.genderCount       : [],
          appointmentStatus: Array.isArray(json.data.appointmentStatus) ? json.data.appointmentStatus : [],
          doctorSummary:     Array.isArray(json.data.doctorSummary)     ? json.data.doctorSummary     : [],
        });
      } else {
        setError(json?.message || "Unable to load reports.");
      }
    } catch (err) {
      setError("Unable to load reports. Check backend and MySQL.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (downloadRef.current && !downloadRef.current.contains(e.target)) {
        setShowDownloadMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // When a specific doctor is selected, the WHOLE report scopes to that doctor —
  // patients, appointments, gender breakdown, status breakdown, chart, PDF, all
  // of it — not just the Doctor-wise Summary table. "Total Doctors" is the one
  // exception: "how many doctors work here" doesn't become 1 just because you're
  // looking at one doctor's report, so it always stays hospital-wide.
  const selectedDoctorRow = useMemo(() => {
    if (selectedDoctor === "All Doctors") return null;
    return reports.doctorSummary.find((d) => d.doctor === selectedDoctor) || null;
  }, [reports.doctorSummary, selectedDoctor]);

  const isScoped = !!selectedDoctorRow;

  const totalPatientsDisplay = isScoped ? Number(selectedDoctorRow.totalAppointments || 0) : reports.totalPatients;
  const totalAppointmentsDisplay = isScoped ? Number(selectedDoctorRow.totalAppointments || 0) : reports.totalAppointments;

  const maleCount    = isScoped ? Number(selectedDoctorRow.male   || 0)
    : (reports.genderCount.find(g => g.gender === 'Male')   ? Number(reports.genderCount.find(g => g.gender === 'Male').count)   : 0);
  const femaleCount  = isScoped ? Number(selectedDoctorRow.female || 0)
    : (reports.genderCount.find(g => g.gender === 'Female') ? Number(reports.genderCount.find(g => g.gender === 'Female').count) : 0);
  const othersCount  = isScoped ? Number(selectedDoctorRow.others || 0)
    : reports.genderCount.filter(g => g.gender !== 'Male' && g.gender !== 'Female').reduce((t, g) => t + Number(g.count || 0), 0);

  const scheduledCount = isScoped
    ? Number(selectedDoctorRow.scheduled || 0) + Number(selectedDoctorRow.pending || 0)
    : reports.appointmentStatus.filter(s => s.status === 'Scheduled' || s.status === 'Pending Doctor Approval').reduce((t, s) => t + Number(s.count || 0), 0);
  const completedCount = isScoped
    ? Number(selectedDoctorRow.completed || 0)
    : (reports.appointmentStatus.find(s => s.status === 'Completed') ? Number(reports.appointmentStatus.find(s => s.status === 'Completed').count) : 0);
  const cancelledCount = isScoped
    ? Number(selectedDoctorRow.cancelled || 0) + Number(selectedDoctorRow.noShow || 0)
    : reports.appointmentStatus.filter(s => s.status === 'Cancelled' || s.status === 'No Show').reduce((t, s) => t + Number(s.count || 0), 0);

  const pendingCount = scheduledCount;

  const doctorNames = useMemo(
    () => reports.doctorSummary.map((item) => item.doctor),
    [reports.doctorSummary]
  );

  const filteredDoctorSummary = useMemo(() => {
    if (selectedDoctor === "All Doctors") return reports.doctorSummary;
    return reports.doctorSummary.filter((item) => item.doctor === selectedDoctor);
  }, [reports.doctorSummary, selectedDoctor]);

  const clearFilters = () => setSelectedDoctor("All Doctors");

  const commonChartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } };

  const overallChartData = {
    labels: ["Patients", "Doctors", "Appointments"],
    datasets: [{
      label: "Total Count",
      data: [totalPatientsDisplay, reports.totalDoctors, totalAppointmentsDisplay],
      backgroundColor: ["#2f8f83", "#6366f1", "#f59e0b"],
      borderColor: ["#20675e", "#4338ca", "#d97706"],
      borderWidth: 1,
    }],
  };

  const genderChartData = {
    labels: ["Male", "Female", "Others"],
    datasets: [{
      label: "Patients",
      data: [maleCount, femaleCount, othersCount],
      backgroundColor: ["#3b82f6", "#ec4899", "#8b5cf6"],
      borderWidth: 1,
    }],
  };

  const appointmentStatusChartData = {
    labels: ["Scheduled / Pending", "Completed", "Cancelled / No Show"],
    datasets: [{
      label: "Appointments",
      data: [scheduledCount, completedCount, cancelledCount],
      backgroundColor: ["#f59e0b", "#10b981", "#ef4444"],
      borderWidth: 1,
    }],
  };

  const doctorAppointmentChartData = {
    labels: filteredDoctorSummary.length > 0
      ? filteredDoctorSummary.map((item) => item.doctor)
      : ["No matching doctor"],
    datasets: [{
      label: "Appointments",
      data: filteredDoctorSummary.length > 0
        ? filteredDoctorSummary.map((item) => Number(item.totalAppointments || 0))
        : [0],
      backgroundColor: "#2f8f83",
      borderColor: "#20675e",
      borderWidth: 1,
    }],
  };

  const downloadExcel = () => {
    const summaryData = [{
      Scope: isScoped ? selectedDoctor : "All Doctors (hospital-wide)",
      "Total Patients": totalPatientsDisplay,
      "Total Doctors": reports.totalDoctors,
      "Total Appointments": totalAppointmentsDisplay,
      "Male Patients": maleCount,
      "Female Patients": femaleCount,
      "Other Patients": othersCount,
      "Pending Appointments": pendingCount,
      "Completed Appointments": completedCount,
      "Cancelled Appointments": cancelledCount,
    }];
    const doctorData = filteredDoctorSummary.map((item, i) => ({
      "S.No": i + 1,
      Doctor: item.doctor,
      "Total Appointments": Number(item.totalAppointments || 0),
    }));
    // These two mirror whatever's currently scoped (hospital-wide or the
    // selected doctor), same as the Summary sheet above and the on-screen charts.
    const statusData = [
      { Status: "Scheduled / Pending", Count: scheduledCount },
      { Status: "Completed", Count: completedCount },
      { Status: "Cancelled / No Show", Count: cancelledCount },
    ];
    const genderData = [
      { Gender: "Male", Count: maleCount },
      { Gender: "Female", Count: femaleCount },
      { Gender: "Others", Count: othersCount },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(sanitizeSpreadsheetRows(summaryData)), "Summary");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(sanitizeSpreadsheetRows(doctorData)),  "Doctor Summary");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(sanitizeSpreadsheetRows(statusData)),  "Appointment Status");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(sanitizeSpreadsheetRows(genderData)),  "Gender Summary");
    XLSX.writeFile(workbook, "HOD_Dental_Report.xlsx");
  };

  const downloadPDF = async () => {
    const element = document.getElementById("hod-pdf-content");
    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = 210;
    const pageHeight = 297;
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    // Paginate across multiple A4 pages if the report runs long (e.g. many doctors)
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

    pdf.save("HOD_Dental_Report.pdf");
  };

  if (loading) {
    return (
      <div className="layout">
        <Sidebar />
        <div className="dashboard">
          <h1 className="page-title">Reports</h1>
          <p>Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="layout">
      <Sidebar />
      <div className="dashboard">
        <h1 className="page-title">{isScoped ? `Report for ${selectedDoctor}` : "HOD Reports"}</h1>
        <p className="report-period">
          {isScoped ? "Scoped to this doctor only — clear the filter for the hospital-wide report." : "Live report connected to MySQL database"}
        </p>

        {error && (
          <div className="reports-error">
            <p>{error}</p>
            <button type="button" className="search-btn" onClick={fetchReports}>Retry</button>
          </div>
        )}

        <div className="filters-section">
          <select value={selectedDoctor} onChange={(e) => setSelectedDoctor(e.target.value)}>
            <option value="All Doctors">All Doctors</option>
            {doctorNames.map((name, i) => (
              <option key={`${name}-${i}`} value={name}>{name}</option>
            ))}
          </select>
          <button type="button" className="search-btn" onClick={clearFilters}>Clear</button>
          <div className="download-dropdown" ref={downloadRef}>
            <button type="button" className="download-btn" onClick={() => setShowDownloadMenu((prev) => !prev)}>
              Download
            </button>
            {showDownloadMenu && (
              <div className="download-menu">
                <button type="button" className="download-menu-item" onClick={() => { downloadExcel(); setShowDownloadMenu(false); }}>
                  Excel
                </button>
                <button type="button" className="download-menu-item" onClick={() => { downloadPDF(); setShowDownloadMenu(false); }}>
                  PDF
                </button>
              </div>
            )}
          </div>
          <button type="button" className="search-btn" onClick={fetchReports}>Refresh</button>
        </div>

        <div className="summary-cards">
          <div className="summary-card"><h3>Total Patients</h3><p>{totalPatientsDisplay}</p></div>
          <div className="summary-card"><h3>Total Doctors</h3><p>{reports.totalDoctors}</p></div>
          <div className="summary-card"><h3>Total Appointments</h3><p>{totalAppointmentsDisplay}</p></div>
          <div className="summary-card"><h3>Completed</h3><p>{completedCount}</p></div>
        </div>

        <div className="report-cards-grid">
          <div className="report-card">
            <h2>{isScoped ? `${selectedDoctor} — Count` : "Overall Database Count"}</h2>
            <div className="graph-box">
              <Bar data={overallChartData} options={commonChartOptions} />
            </div>
          </div>
          <div className="report-card">
            <h2>{isScoped ? "Patient Gender Distribution (this doctor)" : "Patient Gender Distribution"}</h2>
            <div className="graph-box">
              <Pie data={genderChartData} options={commonChartOptions} />
            </div>
          </div>
          <div className="report-card">
            <h2>{isScoped ? "Appointment Status (this doctor)" : "Appointment Status"}</h2>
            <div className="graph-box">
              <Pie data={appointmentStatusChartData} options={commonChartOptions} />
            </div>
          </div>
          <div className="report-card">
            <h2>Doctor-wise Appointments</h2>
            <div className="graph-box">
              <Bar data={doctorAppointmentChartData} options={commonChartOptions} />
            </div>
          </div>
        </div>

        <div className="report-card doctor-summary-card">
          <h2>Doctor-wise Summary</h2>
          <p>Showing {filteredDoctorSummary.length} of {reports.doctorSummary.length} doctors</p>
          <div className="reports-table-container">
            <table>
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Doctor Name</th>
                  <th>Total Appointments</th>
                </tr>
              </thead>
              <tbody>
                {filteredDoctorSummary.length > 0 ? (
                  filteredDoctorSummary.map((item, i) => (
                    <tr key={`${item.doctor}-${i}`}>
                      <td>{i + 1}</td>
                      <td>{item.doctor}</td>
                      <td>{item.totalAppointments || 0}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="3">No doctor matched your search.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Hidden, fully-styled layout captured by html2canvas for the PDF export —
          kept off-screen rather than reusing the on-screen chart cards, since
          Chart.js canvases don't rasterize reliably and a print layout needs its
          own spacing/sizing anyway. */}
      <div id="hod-pdf-content" style={{ position: "absolute", left: "-9999px", top: 0 }}>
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

          <h1 className="pdf-report-title">{isScoped ? `Doctor Report — ${selectedDoctor}` : "HOD Dental Report"}</h1>
          <p className="pdf-generated">Generated: {new Date().toLocaleString()}</p>

          <h3 className="pdf-section-title">{isScoped ? `Summary — ${selectedDoctor}` : "Overall Summary"}</h3>
          <div className="pdf-summary-grid">
            <div className="pdf-stat-box"><span>Total Patients</span><strong>{totalPatientsDisplay}</strong></div>
            <div className="pdf-stat-box"><span>Total Doctors</span><strong>{reports.totalDoctors}</strong></div>
            <div className="pdf-stat-box"><span>Total Appointments</span><strong>{totalAppointmentsDisplay}</strong></div>
            <div className="pdf-stat-box"><span>Completed</span><strong>{completedCount}</strong></div>
            <div className="pdf-stat-box"><span>Pending</span><strong>{pendingCount}</strong></div>
            <div className="pdf-stat-box"><span>Cancelled</span><strong>{cancelledCount}</strong></div>
          </div>

          <h3 className="pdf-section-title">Patient Gender Distribution{isScoped ? " (this doctor)" : ""}</h3>
          <table className="pdf-table">
            <thead><tr><th>Male</th><th>Female</th><th>Others</th></tr></thead>
            <tbody><tr><td>{maleCount}</td><td>{femaleCount}</td><td>{othersCount}</td></tr></tbody>
          </table>

          <h3 className="pdf-section-title">
            Doctor-wise Summary
            {selectedDoctor !== "All Doctors" && <span className="pdf-filter-note"> — filtered to {selectedDoctor}</span>}
          </h3>
          <table className="pdf-table">
            <thead>
              <tr><th>S.No</th><th>Doctor Name</th><th>Total Appointments</th></tr>
            </thead>
            <tbody>
              {filteredDoctorSummary.length > 0 ? (
                filteredDoctorSummary.map((item, i) => (
                  <tr key={`${item.doctor}-${i}`}>
                    <td>{i + 1}</td><td>{item.doctor}</td><td>{item.totalAppointments || 0}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="3">No doctor matched your search.</td></tr>
              )}
            </tbody>
          </table>

          <p className="pdf-footer-note">
            SRM Dental Hospital Management System — this report reflects live data at the time it was generated.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Reports;
