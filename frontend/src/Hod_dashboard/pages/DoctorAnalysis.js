import React, { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import "../styles/DoctorAnalysis.css";
import OldNewPatientsGraph from "../Charts/OldNewPatientsGraph";
import api from "../../utils/api";

function DoctorAnalysis() {
  const [doctorId, setDoctorId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [doctors, setDoctors] = useState([]);
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [isSearched, setIsSearched] = useState(false);

  // Load doctor dropdown on mount + default stats/chart
  useEffect(() => {
    api("/analysis/doctors")
      .then((json) => { if (json.success) setDoctors(json.data); })
      .catch((err) => console.error("Error loading doctors:", err));

    fetchStats("");
    fetchChart("");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const buildQuery = (id) => {
    const params = new URLSearchParams();
    if (id) params.append("doctor_id", id);
    if (fromDate) params.append("from_date", fromDate);
    if (toDate) params.append("to_date", toDate);
    return params.toString();
  };

  const fetchStats = (id) => {
    const query = buildQuery(id);
    api(`/analysis/stats${query ? "?" + query : ""}`)
      .then((json) => { if (json.success) setStats(json.data); })
      .catch((err) => console.error("Error loading stats:", err));
  };

  const fetchChart = (id) => {
    const query = buildQuery(id);
    api(`/analysis/chart${query ? "?" + query : ""}`)
      .then((json) => { if (json.success) setChartData(json.data); })
      .catch((err) => console.error("Error loading chart:", err));
  };

  const handleSearch = () => {
    fetchStats(doctorId);
    fetchChart(doctorId);
    setIsSearched(true);
  };

  const handleReset = () => {
    setDoctorId("");
    setFromDate("");
    setToDate("");
    setIsSearched(false);
    fetchStats("");
    fetchChart("");
  };

  // Sum monthly chart data for OldNewPatientsGraph
  const totalNew = chartData.reduce((sum, item) => sum + (item.new_patients || 0), 0);
  const totalOld = chartData.reduce((sum, item) => sum + (item.old_patients || 0), 0);

  return (
    <div className="layout">
      <Sidebar />

      <div className="dashboard">
        <h2 className="dashboard-overview">Doctor Analysis</h2>

        {/* SEARCH */}
        <div className="search-container">
          <select
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
          >
            <option value="">All Doctors</option>
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <button onClick={handleSearch}>Search</button>
          {isSearched && (
            <button onClick={handleReset} style={{ marginLeft: "8px" }}>
              Reset
            </button>
          )}
        </div>

        {/* TILES */}
        <div className="tile-container">
          {!isSearched ? (
            <>
              <div className="tile">
                <h4>Total Doctors</h4>
                <p>{doctors.length}</p>
              </div>
              <div className="tile">
                <h4>Total Patients</h4>
                <p>{stats?.total_patients ?? 0}</p>
              </div>
              <div className="tile">
                <h4>Approved</h4>
                <p>{stats?.approved ?? 0}</p>
              </div>
              <div className="tile">
                <h4>Redo</h4>
                <p>{stats?.redo ?? 0}</p>
              </div>
            </>
          ) : (
            <>
              <div className="tile">
                <h4>Total Cases</h4>
                <p>{stats?.total_cases ?? 0}</p>
              </div>
              <div className="tile">
                <h4>Patients</h4>
                <p>{stats?.total_patients ?? 0}</p>
              </div>
              <div className="tile">
                <h4>Approved</h4>
                <p>{stats?.approved ?? 0}</p>
              </div>
              <div className="tile">
                <h4>Redo</h4>
                <p>{stats?.redo ?? 0}</p>
              </div>
            </>
          )}
        </div>

        {/* GRAPH */}
        <div className="graph-container">
          <OldNewPatientsGraph
            newPatients={totalNew}
            oldPatients={totalOld}
          />
        </div>
      </div>
    </div>
  );
}

export default DoctorAnalysis;
