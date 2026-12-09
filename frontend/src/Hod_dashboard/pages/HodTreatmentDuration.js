import React, { useState, useEffect, useRef } from "react";
import Sidebar from "../components/Sidebar";
import "../styles/HodTreatmentDuration.css";
import api from "../../utils/api";

/* ── helpers ── */
const fmtDuration = (seconds) => {
  if (seconds == null || seconds < 0) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")} min ${String(s).padStart(2, "0")} sec`;
};

const fmtDate = (dt) => {
  if (!dt) return "—";
  const d = new Date(dt);
  if (isNaN(d)) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const fmtTime = (dt) => {
  if (!dt) return "—";
  const d = new Date(dt);
  if (isNaN(d)) return "—";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
};

const liveDurationSec = (startedAt) =>
  Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);

/* color class based on minutes taken */
const durationClass = (seconds) => {
  if (seconds == null) return "hod-td-done-duration";
  const mins = seconds / 60;
  if (mins <= 30) return "hod-td-dur-green";
  if (mins <= 60) return "hod-td-dur-orange";
  return "hod-td-dur-red";
};

const todayStr = () => new Date().toISOString().slice(0, 10);

/* ── summary stats ── */
const calcSummary = (sessions) => {
  const total      = sessions.length;
  const completed  = sessions.filter((s) => s.status === "completed").length;
  const inProgress = sessions.filter((s) => s.status === "in_progress").length;
  const durations  = sessions.filter((s) => s.duration_seconds).map((s) => s.duration_seconds);
  const avgSec     = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;
  return { total, completed, inProgress, avgSec };
};

/* ── mock data ── */
/* ════════════════════════════════════════════════════════ */
const HodTreatmentDuration = () => {
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors]   = useState([]);
  const [loading, setLoading]   = useState(false);
  const [, setTick]             = useState(0);

  /* filters */
  const [filterDoctor, setFilterDoctor] = useState("");
  const [filterFrom,   setFilterFrom]   = useState("");
  const [filterTo,     setFilterTo]     = useState("");

  const intervalRef = useRef(null);

  useEffect(() => {
    api("/treatment/hod/doctors")
      .then((r) => { if (r?.success) setDoctors(r.data || []); })
      .catch(() => {});
  }, []);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterDoctor) params.append("user_id",   filterDoctor);
      if (filterFrom)   params.append("from_date", filterFrom);
      if (filterTo)     params.append("to_date",   filterTo);
      const res = await api(`/treatment/hod/all${params.toString() ? "?" + params.toString() : ""}`);
      if (res?.success) setSessions(res.data || []);
    } catch (_) {
      /* leave sessions empty — UI shows "no sessions" state */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSessions(); }, []); // eslint-disable-line

  /* live tick for in-progress rows */
  useEffect(() => {
    intervalRef.current = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  /* apply front-end filters */
  const filtered = sessions.filter((s) => {
    if (filterDoctor && !doctors.find((d) => String(d.user_id) === filterDoctor && s.junior_name === d.name)) return false;
    const sessionDate = s.started_at ? s.started_at.slice(0, 10) : "";
    if (filterFrom && sessionDate < filterFrom) return false;
    if (filterTo   && sessionDate > filterTo)   return false;
    return true;
  });

  const summary = calcSummary(filtered);
  const hasLive = filtered.some((s) => s.status === "in_progress");

  return (
    <div className="layout">
      <Sidebar />
      <div className="dashboard">

        <h1 className="dashboard-overview">Treatment Duration — All Junior Doctors</h1>

        {/* ── summary tiles ── */}
        <div className="hod-td-tiles">
          <div className="hod-td-tile">
            <h4>Total Sessions</h4>
            <p>{summary.total}</p>
          </div>
          <div className="hod-td-tile">
            <h4>Completed</h4>
            <p className="hod-td-tile-green">{summary.completed}</p>
          </div>
          <div className="hod-td-tile">
            <h4>In Progress</h4>
            <p className="hod-td-tile-amber">{summary.inProgress}</p>
          </div>
          <div className="hod-td-tile">
            <h4>Avg Duration</h4>
            <p className="hod-td-tile-blue">{fmtDuration(summary.avgSec)}</p>
          </div>
        </div>

        {/* ── today's patient count per doctor ── */}
        {(() => {
          const today = todayStr();
          const todaySessions = sessions.filter((s) => s.started_at?.slice(0, 10) === today);
          const perDoctor = {};
          todaySessions.forEach((s) => {
            const name = s.junior_name || "Unknown";
            perDoctor[name] = (perDoctor[name] || 0) + 1;
          });
          const entries = Object.entries(perDoctor);
          return entries.length > 0 ? (
            <div className="hod-td-today-section">
              <div className="hod-td-today-title">Today's Patient Count</div>
              <div className="hod-td-today-grid">
                {entries.map(([name, count]) => (
                  <div key={name} className="hod-td-today-card">
                    <span className="hod-td-today-doctor">{name}</span>
                    <span className="hod-td-today-count">{count} patient{count > 1 ? "s" : ""}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null;
        })()}

        {/* ── filters ── */}
        <div className="search-container hod-td-filters">
          <select
            value={filterDoctor}
            onChange={(e) => setFilterDoctor(e.target.value)}
          >
            <option value="">All Junior Doctors</option>
            {doctors.map((d) => (
              <option key={d.user_id} value={d.user_id}>{d.name}</option>
            ))}
          </select>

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

          <button onClick={fetchSessions}>Search</button>
          <button className="hod-td-clear-btn" onClick={() => {
            setFilterDoctor(""); setFilterFrom(""); setFilterTo("");
          }}>Clear</button>
        </div>

        {/* ── section label ── */}
        <div className="hod-td-section-label">
          Treatment Sessions
          {hasLive && <span className="hod-td-live-dot">● LIVE</span>}
        </div>

        {/* ── table ── */}
        {loading ? (
          <p className="hod-td-msg">Loading...</p>
        ) : filtered.length === 0 ? (
          <p className="hod-td-msg">No treatment sessions found.</p>
        ) : (
          <div className="hod-td-table-wrapper">
            <table className="hod-td-table">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Doctor Name</th>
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
                    <tr key={s.id} className={isLive ? "hod-td-row-live" : ""}>
                      <td>{i + 1}</td>
                      <td className="hod-td-doctor">{s.junior_name || "—"}</td>
                      <td className="hod-td-patient-id">{s.patient_id || "—"}</td>
                      <td className="hod-td-patient-name">{s.patient_name || "—"}</td>
                      <td className="hod-td-complaint">{s.chief_complaint || "—"}</td>
                      <td>{fmtDate(s.started_at)}</td>
                      <td>
                        {isLive ? (
                          <div className="hod-td-time-cell">
                            <span className="hod-td-time-range">
                              {fmtTime(s.started_at)} → <em>ongoing</em>
                            </span>
                            <span className="hod-td-live-timer">
                              {fmtDuration(liveDurationSec(s.started_at))}
                            </span>
                          </div>
                        ) : (
                          <div className="hod-td-time-cell">
                            <span className="hod-td-time-range">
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
                          ? <span className="hod-td-badge hod-td-badge-live">In Progress</span>
                          : <span className="hod-td-badge hod-td-badge-done">Completed</span>}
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

export default HodTreatmentDuration;
