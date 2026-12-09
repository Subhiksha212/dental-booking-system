import React, { useState, useEffect, useRef } from "react";
import DoctorSidebar from "../components/DoctorSidebar";
import "../styles/DoctorTreatmentDuration.css";
import api from "../../utils/api";

/* ── helpers ── */
const fmtDate = (dt) => {
  if (!dt) return "—";
  const d = new Date(dt);
  if (isNaN(d)) return "—";
  const dd   = String(d.getDate()).padStart(2, "0");
  const mm   = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const fmtTime = (dt) => {
  if (!dt) return "—";
  const d = new Date(dt);
  if (isNaN(d)) return "—";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
};

const fmtDuration = (seconds) => {
  if (seconds == null || seconds < 0) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")} min ${String(s).padStart(2, "0")} sec`;
};

const liveDurationSec = (startedAt) =>
  Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);

const durationClass = (seconds) => {
  if (seconds == null) return "dr-td-dur-green";
  const mins = seconds / 60;
  if (mins <= 30) return "dr-td-dur-green";
  if (mins <= 60) return "dr-td-dur-orange";
  return "dr-td-dur-red";
};

const todayStr = () => new Date().toISOString().slice(0, 10);

const calcSummary = (sessions) => {
  const total      = sessions.length;
  const completed  = sessions.filter((s) => s.status === "completed").length;
  const inProgress = sessions.filter((s) => s.status === "in_progress").length;
  const durations  = sessions.filter((s) => s.duration_seconds).map((s) => s.duration_seconds);
  const avgSec     = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;
  const today      = sessions.filter((s) => s.started_at?.slice(0, 10) === todayStr()).length;
  return { total, completed, inProgress, avgSec, today };
};

/* ════════════════════════════════════════════════════════ */
const DoctorTreatmentDuration = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading]   = useState(false);
  const [, setTick]             = useState(0);
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo,   setFilterTo]   = useState("");

  const intervalRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api("/treatment/history");
        if (res?.success) setSessions(res.data || []);
      } catch (_) {
        /* leave sessions empty — UI shows "no sessions" state */
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  /* live tick every second for in-progress rows */
  useEffect(() => {
    intervalRef.current = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  /* front-end date filter */
  const filtered = sessions.filter((s) => {
    const d = s.started_at ? s.started_at.slice(0, 10) : "";
    if (filterFrom && d < filterFrom) return false;
    if (filterTo   && d > filterTo)   return false;
    return true;
  });

  const summary = calcSummary(filtered);
  const hasLive = filtered.some((s) => s.status === "in_progress");

  return (
    <div className="layout">
      <DoctorSidebar />
      <div className="dashboard">

        <h1 className="dashboard-title">Treatment Duration</h1>

        {/* ── summary tiles ── */}
        <div className="dr-td-tiles">
          <div className="dr-td-tile">
            <h4>Total Sessions</h4>
            <p>{summary.total}</p>
          </div>
          <div className="dr-td-tile">
            <h4>Today's Patients</h4>
            <p className="dr-td-tile-teal">{summary.today}</p>
          </div>
          <div className="dr-td-tile">
            <h4>Completed</h4>
            <p className="dr-td-tile-green">{summary.completed}</p>
          </div>
          <div className="dr-td-tile">
            <h4>In Progress</h4>
            <p className="dr-td-tile-amber">{summary.inProgress}</p>
          </div>
          <div className="dr-td-tile">
            <h4>Avg Duration</h4>
            <p className="dr-td-tile-blue">{fmtDuration(summary.avgSec)}</p>
          </div>
        </div>

        {/* ── filters ── */}
        <div className="search-container dr-td-filters">
          <input
            type="date"
            value={filterFrom}
            onChange={(e) => setFilterFrom(e.target.value)}
          />
          <input
            type="date"
            value={filterTo}
            onChange={(e) => setFilterTo(e.target.value)}
          />
          <button className="dr-td-clear-btn" onClick={() => { setFilterFrom(""); setFilterTo(""); }}>Clear</button>
        </div>

        {/* ── section label ── */}
        <div className="dr-td-section-label">
          My Patient Sessions
          {hasLive && <span className="dr-td-live-dot">● LIVE</span>}
        </div>

        {/* ── table ── */}
        {loading ? (
          <p className="dr-td-msg">Loading...</p>
        ) : filtered.length === 0 ? (
          <p className="dr-td-msg">No treatment sessions found.</p>
        ) : (
          <div className="dr-td-table-wrapper">
            <table className="dr-td-table">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Patient ID</th>
                  <th>Patient Name</th>
                  <th>Chief Complaint</th>
                  <th>Date</th>
                  <th>Time Taken</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, i) => {
                  const isLive = s.status === "in_progress";
                  return (
                    <tr key={s.id} className={isLive ? "dr-td-row-live" : ""}>
                      <td>{i + 1}</td>
                      <td className="dr-td-patient-id">{s.patient_id || "—"}</td>
                      <td className="dr-td-patient-name">{s.patient_name || "—"}</td>
                      <td className="dr-td-complaint">{s.chief_complaint || "—"}</td>
                      <td>{fmtDate(s.started_at)}</td>
                      <td>
                        {isLive ? (
                          <div className="dr-td-time-cell">
                            <span className="dr-td-time-range">
                              {fmtTime(s.started_at)} → <em>ongoing</em>
                            </span>
                            <span className="dr-td-live-timer">
                              {fmtDuration(liveDurationSec(s.started_at))}
                            </span>
                          </div>
                        ) : (
                          <div className="dr-td-time-cell">
                            <span className="dr-td-time-range">
                              {fmtTime(s.started_at)} → {fmtTime(s.completed_at)}
                            </span>
                            <span className={durationClass(s.duration_seconds)}>
                              {fmtDuration(s.duration_seconds)}
                            </span>
                          </div>
                        )}
                      </td>
                      <td>
                        {isLive
                          ? <span className="dr-td-badge dr-td-badge-live">In Progress</span>
                          : <span className="dr-td-badge dr-td-badge-done">Completed</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
};

export default DoctorTreatmentDuration;
