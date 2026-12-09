import React from "react";
import { useParams, useNavigate } from "react-router-dom";

const CaseSheetPlaceholder = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();

  return (
    <div style={{ padding: 20 }}>
      <div
        style={{
          background: "#fff",
          border: "1px solid #e5e7eb",
          borderRadius: 10,
          padding: 20,
          maxWidth: 700,
          boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
        }}
      >
        <h2 style={{ margin: "0 0 10px", color: "#2f8f83" }}>Case Sheet</h2>

        <p style={{ margin: "0 0 8px", color: "#374151" }}>
          Case sheet details are not available yet.
        </p>

        <p style={{ margin: "0 0 16px", color: "#111827" }}>
          <strong>Patient ID:</strong>{" "}
          {patientId ? decodeURIComponent(patientId) : "N/A"}
        </p>

        <button
          onClick={() => navigate(-1)}
          style={{
            border: "1px solid #2f8f83",
            background: "#fff",
            color: "#2f8f83",
            borderRadius: 8,
            padding: "8px 14px",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          Back
        </button>
      </div>
    </div>
  );
};

export default CaseSheetPlaceholder;