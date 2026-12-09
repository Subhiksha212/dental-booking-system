import React, { useState, useEffect } from "react";
import DoctorSidebar from "../components/DoctorSidebar";
import "../../Intermediate_Doctor/styles/Intermediate.css";
import "../../Hod_dashboard/styles/HodConsulting.css";
import api from "../../utils/api";

const fmtDateTime = (dt) => {
  if (!dt) return "—";
  const d = new Date(dt);
  return isNaN(d) ? "—" : d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const DoctorConsulting = () => {
  const [threads, setThreads]     = useState([]);
  const [loading, setLoading]     = useState(false);
  const [expanded, setExpanded]   = useState(null);
  const [replyText, setReplyText] = useState({});
  const [sending, setSending]     = useState({});
  const [error, setError]         = useState({});

  const loadInbox = async () => {
    setLoading(true);
    try {
      const res = await api("/consulting/inbox");
      if (res?.success) setThreads(res.data || []);
    } catch (_) {
      /* leave threads empty — UI shows "no requests" state */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadInbox(); }, []);

  const handleSendReply = async (threadId) => {
    const text = (replyText[threadId] || "").trim();
    if (!text) return;

    setSending((p) => ({ ...p, [threadId]: true }));
    setError((p) => ({ ...p, [threadId]: "" }));
    try {
      const res = await api(`/consulting/reply/${threadId}`, {
        method: "PUT",
        body: JSON.stringify({ reply: text }),
      });
      if (res?.success) {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId
              ? { ...t, reply: text, replied_by_name: res.replied_by_name, status: "replied", replied_at: new Date().toISOString() }
              : t
          )
        );
        setReplyText((p) => ({ ...p, [threadId]: "" }));
      } else {
        setError((p) => ({ ...p, [threadId]: res?.message || "Failed to send reply." }));
      }
    } catch (_) {
      setError((p) => ({ ...p, [threadId]: "Network error. Please try again." }));
    } finally {
      setSending((p) => ({ ...p, [threadId]: false }));
    }
  };

  const pending = threads.filter((t) => t.status === "pending").length;
  const replied = threads.filter((t) => t.status === "replied").length;

  return (
    <div className="im-layout">
      <DoctorSidebar />
      <div className="im-main">
        <h1 className="im-page-title">Consulting Requests</h1>

        {/* ── Summary tiles ── */}
        <div className="hod-consult-tiles">
          <div className="hod-consult-tile">
            <h4>Total</h4>
            <p>{threads.length}</p>
          </div>
          <div className="hod-consult-tile">
            <h4>Awaiting Reply</h4>
            <p className="hod-consult-tile-amber">{pending}</p>
          </div>
          <div className="hod-consult-tile">
            <h4>Replied</h4>
            <p className="hod-consult-tile-green">{replied}</p>
          </div>
        </div>

        {loading ? (
          <p className="im-consult-msg">Loading...</p>
        ) : threads.length === 0 ? (
          <p className="im-consult-msg">No consulting requests received.</p>
        ) : (
          <div className="im-consult-list">
            {threads.map((t, i) => (
              <div key={t.id} className="im-consult-card">
                {/* ── Card header ── */}
                <div className="im-consult-card-header">
                  <div className="im-consult-meta">
                    <div className="im-consult-row">
                      <span className="im-consult-field-label">S.No</span>
                      <span className="im-consult-field-value">{i + 1}</span>
                    </div>
                    <div className="im-consult-row">
                      <span className="im-consult-field-label">From</span>
                      <span className="im-consult-field-value">{t.sent_by_name}</span>
                    </div>
                    <div className="im-consult-row">
                      <span className="im-consult-field-label">Patient</span>
                      <span className="im-consult-field-value">
                        {t.patient_name || "—"}{t.patient_id ? ` (${t.patient_id})` : ""}
                      </span>
                    </div>
                    {t.casesheet_label && (
                      <div className="im-consult-row">
                        <span className="im-consult-field-label">Case Sheet</span>
                        <span className="im-consult-field-value">{t.casesheet_label}</span>
                      </div>
                    )}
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
                    {expanded === t.id ? "▲ Collapse" : "▼ View & Reply"}
                  </button>
                </div>

                {/* ── Expanded section ── */}
                {expanded === t.id && (
                  <div className="im-consult-body">
                    <div className="im-consult-section-title">Your Reply</div>
                    {t.status === "replied" ? (
                      <>
                        <div className="im-consult-reply-box">{t.reply}</div>
                        <p className="im-consult-reply-time">
                          Replied by {t.replied_by_name || "you"} · {fmtDateTime(t.replied_at)}
                        </p>
                      </>
                    ) : (
                      <div className="im-consult-reply-area">
                        <textarea
                          rows={4}
                          placeholder="Type your clinical opinion / advice here..."
                          value={replyText[t.id] || ""}
                          onChange={(e) => setReplyText((p) => ({ ...p, [t.id]: e.target.value }))}
                        />
                        {error[t.id] && <p className="im-consult-form-error">{error[t.id]}</p>}
                        <button
                          className="im-modal-confirm"
                          onClick={() => handleSendReply(t.id)}
                          disabled={sending[t.id] || !(replyText[t.id] || "").trim()}
                        >
                          {sending[t.id] ? "Sending..." : "Send Reply"}
                        </button>
                      </div>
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

export default DoctorConsulting;
