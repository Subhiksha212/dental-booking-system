import React, { useState, useEffect } from "react";
import IntermediateSidebar from "../components/IntermediateSidebar";
import "../styles/Intermediate.css";
import api from "../../utils/api";

const fmtDateTime = (dt) => {
  if (!dt) return "—";
  const d = new Date(dt);
  return isNaN(d) ? "—" : d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const EMPTY_FORM = { target_role: "", patient_name: "", patient_id: "", casesheet_label: "", question: "" };

const IntermediateConsulting = () => {
  const [threads, setThreads]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [expanded, setExpanded]     = useState(null);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [sending, setSending]       = useState(false);
  const [sendError, setSendError]   = useState("");
  const [sendSuccess, setSendSuccess] = useState("");

  const loadThreads = async () => {
    setLoading(true);
    try {
      const res = await api("/consulting/my-requests");
      setThreads(res?.success ? res.data : []);
    } catch (_) {
      setThreads([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadThreads(); }, []); // eslint-disable-line

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setSendError("");
    setSendSuccess("");
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!form.target_role) { setSendError("Please choose who to send this to."); return; }
    if (!form.question.trim()) { setSendError("Question cannot be empty."); return; }

    setSending(true);
    setSendError("");
    try {
      const res = await api("/consulting/send", {
        method: "POST",
        body: JSON.stringify({
          target_role:     form.target_role,
          patient_name:    form.patient_name,
          patient_id:      form.patient_id,
          casesheet_label: form.casesheet_label,
          question:        form.question,
        }),
      });
      if (res?.success) {
        setSendSuccess("Consulting request sent successfully.");
        setForm(EMPTY_FORM);
        loadThreads();
      } else {
        setSendError(res?.message || "Failed to send. Try again.");
      }
    } catch (_) {
      setSendError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="im-layout">
      <IntermediateSidebar />
      <div className="im-main">
        <h1 className="im-page-title">Consulting</h1>

        {/* ── New Request Form ── */}
        <div className="im-consult-new-card">
          <div className="im-consult-new-title">Send a Consulting Request</div>
          <form onSubmit={handleSend}>

            {/* Target selector */}
            <div className="im-consult-form-group">
              <label className="im-consult-form-label">Send To</label>
              <div className="im-consult-target-row">
                <button
                  type="button"
                  className={`im-consult-target-btn${form.target_role === "doctor" ? " active" : ""}`}
                  onClick={() => setForm((f) => ({ ...f, target_role: "doctor" }))}
                >
                  Doctor
                </button>
                <button
                  type="button"
                  className={`im-consult-target-btn${form.target_role === "hod" ? " active" : ""}`}
                  onClick={() => setForm((f) => ({ ...f, target_role: "hod" }))}
                >
                  HOD
                </button>
              </div>
            </div>

            {/* Patient details */}
            <div className="im-consult-form-grid">
              <div className="im-consult-form-group">
                <label className="im-consult-form-label">Patient Name</label>
                <input
                  name="patient_name"
                  value={form.patient_name}
                  onChange={handleChange}
                  placeholder="e.g. Rajan S"
                />
              </div>
              <div className="im-consult-form-group">
                <label className="im-consult-form-label">Patient ID</label>
                <input
                  name="patient_id"
                  value={form.patient_id}
                  onChange={handleChange}
                  placeholder="e.g. P1003"
                />
              </div>
              <div className="im-consult-form-group">
                <label className="im-consult-form-label">Case Sheet Ref.</label>
                <input
                  name="casesheet_label"
                  value={form.casesheet_label}
                  onChange={handleChange}
                  placeholder="e.g. CS-001"
                />
              </div>
            </div>

            {/* Question */}
            <div className="im-consult-form-group">
              <label className="im-consult-form-label">Your Question / Request</label>
              <textarea
                name="question"
                rows={4}
                value={form.question}
                onChange={handleChange}
                placeholder="Describe the clinical query clearly..."
              />
            </div>

            {sendError   && <p className="im-consult-form-error">{sendError}</p>}
            {sendSuccess && <p className="im-consult-form-success">{sendSuccess}</p>}

            <button type="submit" className="im-modal-confirm" disabled={sending}>
              {sending ? "Sending..." : "Send Request"}
            </button>
          </form>
        </div>

        {/* ── Sent Requests List ── */}
        <div className="im-consult-section-heading">My Sent Requests</div>

        {loading ? (
          <p className="im-consult-msg">Loading...</p>
        ) : threads.length === 0 ? (
          <p className="im-consult-msg">No consulting requests sent yet.</p>
        ) : (
          <div className="im-consult-list">
            {threads.map((t, i) => (
              <div key={t.id} className="im-consult-card">
                <div className="im-consult-card-header">
                  <div className="im-consult-meta">
                    <div className="im-consult-row">
                      <span className="im-consult-field-label">S.No</span>
                      <span className="im-consult-field-value">{i + 1}</span>
                    </div>
                    <div className="im-consult-row">
                      <span className="im-consult-field-label">Sent To</span>
                      <span className="im-consult-field-value im-consult-target-tag">
                        {t.target_role === "hod" ? "HOD" : "Doctor"}
                      </span>
                    </div>
                    <div className="im-consult-row">
                      <span className="im-consult-field-label">Patient</span>
                      <span className="im-consult-field-value">
                        {t.patient_name || "—"}{t.patient_id ? ` (${t.patient_id})` : ""}
                      </span>
                    </div>
                    <div className="im-consult-row">
                      <span className="im-consult-field-label">Date</span>
                      <span className="im-consult-field-value">{fmtDateTime(t.created_at)}</span>
                    </div>
                    <div className="im-consult-row">
                      <span className="im-consult-field-label">Question</span>
                      <span className="im-consult-field-value">{t.question}</span>
                    </div>
                    <div className="im-consult-row">
                      <span className="im-consult-field-label">Status</span>
                      <span className={`im-badge ${t.status === "replied" ? "im-badge-forwarded" : "im-badge-pending"}`}>
                        {t.status === "replied" ? "Replied" : "Awaiting Reply"}
                      </span>
                    </div>
                  </div>

                  <button
                    className="im-consult-expand-btn"
                    onClick={() => setExpanded(expanded === t.id ? null : t.id)}
                  >
                    {expanded === t.id ? "▲ Collapse" : "▼ View Reply"}
                  </button>
                </div>

                {expanded === t.id && (
                  <div className="im-consult-body">
                    <div className="im-consult-section-title">
                      Reply{t.replied_by_name ? ` from ${t.replied_by_name}` : ""}
                      {t.replied_at && <span className="im-consult-reply-time"> · {fmtDateTime(t.replied_at)}</span>}
                    </div>
                    {t.reply ? (
                      <div className="im-consult-reply-box">{t.reply}</div>
                    ) : (
                      <p className="im-consult-no-reply">No reply yet.</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
};

export default IntermediateConsulting;
