import React, { useState, useEffect, useRef } from "react";
import JuniorSidebar from "../components/JuniorSidebar";
import "../styles/Junior.css";
import api from "../../utils/api";

/* Format seconds → "MM:SS" */
const fmtDuration = (seconds) => {
  if (seconds == null || seconds < 0) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

/* Format a datetime string → "10:15:20 AM" */
const fmtTime = (dt) => {
  if (!dt) return "—";
  const d = new Date(dt);
  if (isNaN(d)) return "—";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
};

/* Format a datetime string → "16-09-2026" */
const fmtDate = (dt) => {
  if (!dt) return "—";
  const d = new Date(dt);
  if (isNaN(d)) return "—";
  const dd   = String(d.getDate()).padStart(2, "0");
  const mm   = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

/* color class based on minutes taken */
const durationClass = (seconds) => {
  if (seconds == null) return "jr-dur-green";
  const mins = seconds / 60;
  if (mins <= 30) return "jr-dur-green";
  if (mins <= 60) return "jr-dur-orange";
  return "jr-dur-red";
};

/* Merge backend sessions with localStorage fallback sessions */
const mergeWithLocalStorage = (backendSessions) => {
  const lsEntries = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith("treatmentStart_")) {
      const apptId = key.replace("treatmentStart_", "");
      const startedAt = localStorage.getItem(key);
      const alreadyInBackend = backendSessions.some(
        (s) => String(s.appointment_id) === String(apptId)
      );
      if (!alreadyInBackend) {
        lsEntries.push({
          id: `ls_${apptId}`,
          appointment_id: apptId,
          patient_name: `Appointment #${apptId}`,
          casesheet_label: `APPT-${apptId}`,
          started_at: startedAt,
          completed_at: null,
          duration_seconds: null,
          status: "in_progress",
          fromLocalStorage: true,
        });
      }
    }
  }
  return [...backendSessions, ...lsEntries];
};

const calcSummary = (sessions) => {
  const total      = sessions.length;
  const completed  = sessions.filter((s) => s.status === "completed").length;
  const inProgress = sessions.filter((s) => s.status === "in_progress").length;
  const durations  = sessions.filter((s) => s.duration_seconds).map((s) => s.duration_seconds);
  const avgSec     = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;
  return { total, completed, inProgress, avgSec };
};

const JuniorTreatmentList = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [, setTick] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api("/treatment/history");
        setSessions(mergeWithLocalStorage(res?.success ? (res.data || []) : []));
      } catch (_) {
        setSessions(mergeWithLocalStorage([]));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    intervalRef.current = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const getLiveDurationSeconds = (startedAt) => {
    if (!startedAt) return 0;
    return Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
  };

  const hasInProgress = sessions.some((s) => s.status === "in_progress");
  const summary = calcSummary(sessions);

  return (
    <div className="jr-layout">
      <JuniorSidebar />
      <div className="jr-main">
        <h1 className="jr-page-title">My Treatment List</h1>

        {/* ── summary tiles ── */}
        <div className="jr-stats-row">
          <div className="jr-stat-card">
            <h4>Total Sessions</h4>
            <p>{summary.total}</p>
          </div>
          <div className="jr-stat-card">
            <h4>In Progress</h4>
            <p className="jr-stat-amber">{summary.inProgress}</p>
          </div>
          <div className="jr-stat-card">
            <h4>Completed</h4>
            <p className="jr-stat-green">{summary.completed}</p>
          </div>
          <div className="jr-stat-card">
            <h4>Avg Duration</h4>
            <p className="jr-stat-blue">{fmtDuration(summary.avgSec)}</p>
          </div>
        </div>

        <div className="jr-section-heading">
          Treatment Duration Tracking
          {hasInProgress && <span className="jr-live-indicator">● LIVE</span>}
        </div>

        {loading ? (
          <p className="jr-loading-text">Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <p className="jr-empty-text">No treatment sessions recorded yet. Open a patient's case sheet to start tracking.</p>
        ) : (
          <div className="jr-table-wrapper">
            <table className="jr-table">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Patient Name</th>
                  <th>Case Sheet</th>
                  <th>Date</th>
                  <th>Start Time</th>
                  <th>End Time</th>
                  <th>Duration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s, i) => {
                  const isLive = s.status === "in_progress";
                  const durationSec = isLive
                    ? getLiveDurationSeconds(s.started_at)
                    : s.duration_seconds;

                  return (
                    <tr key={s.id}>
                      <td>{i + 1}</td>
                      <td className="jr-cell-left">{s.patient_name || "—"}</td>
                      <td className="jr-cell-left">{s.casesheet_label || "—"}</td>
                      <td>{fmtDate(s.started_at)}</td>
                      <td>{fmtTime(s.started_at)}</td>
                      <td>{isLive ? <span className="jr-td-muted">In progress</span> : fmtTime(s.completed_at)}</td>
                      <td>
                        {isLive ? (
                          <span className="jr-duration-live">{fmtDuration(durationSec)}</span>
                        ) : (
                          <span className={durationClass(durationSec)}>{fmtDuration(durationSec)}</span>
                        )}
                      </td>
                      <td>
                        {isLive ? (
                          <span className="jr-badge jr-badge-inprogress">In Progress</span>
                        ) : (
                          <span className="jr-badge jr-badge-approved">Completed</span>
                        )}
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

export default JuniorTreatmentList;
