import React, { useState, useEffect } from "react";
import DoctorSidebar from "../components/DoctorSidebar";
import "../styles/MyPerformance.css";
import OldNewPatientsPieChart from "../charts/OldNewPatientsPieChart";
import ApprovedRedoPieChart from "../charts/ApprovedRedoPieChart";
import api from "../../utils/api";

function MyPerformance() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [stats, setStats] = useState({
    total_cases: 0, unique_patients: 0,
    approved: 0, redo: 0,
    new_patients: 0, old_patients: 0
  });
  const [isSearched, setIsSearched] = useState(false);

  const fetchPerformance = (from, to) => {
    const params = new URLSearchParams();
    if (from) params.append("from_date", from);
    if (to)   params.append("to_date", to);
    const query = params.toString();

    api(`/doctor/performance${query ? "?" + query : ""}`)
      .then((json) => { if (json.success) setStats(json.data); })
      .catch((err) => console.error("Error loading performance:", err));
  };

  useEffect(() => { fetchPerformance("", ""); }, []);

  const handleSearch = () => {
    fetchPerformance(fromDate, toDate);
    setIsSearched(true);
  };

  const handleReset = () => {
    setFromDate("");
    setToDate("");
    setIsSearched(false);
    fetchPerformance("", "");
  };

  return (
    <div className="layout">
      <DoctorSidebar />

      <div className="dashboard">
        <h1 className="dashboard-title">My Performance</h1>

        <div className="search-container">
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
            <button onClick={handleReset} style={{ marginLeft: "8px" }}>Reset</button>
          )}
        </div>

        <div className="tile-container">
          <div className="tile"><h4>Total Cases</h4><p className="tile-teal">{stats.total_cases}</p></div>
          <div className="tile"><h4>Patients</h4><p className="tile-blue">{stats.unique_patients}</p></div>
          <div className="tile"><h4>Approved</h4><p className="tile-green">{stats.approved}</p></div>
          <div className="tile"><h4>Redo</h4><p className="tile-amber">{stats.redo}</p></div>
        </div>

        <div className="graph-container">
          <OldNewPatientsPieChart oldPatients={stats.old_patients} newPatients={stats.new_patients} />
          <ApprovedRedoPieChart approved={stats.approved} redo={stats.redo} />
        </div>
      </div>
    </div>
  );
}

export default MyPerformance;