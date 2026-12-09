import React, { useEffect, useState } from "react";
import "../styles/HodPortal.css";
import api from "../../utils/api";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
} from "chart.js";

import { Bar } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
);

function BarGraph() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/charts/monthly-patients")
      .then((json) => {
        if (json.success) setPatients(json.data);
        setLoading(false);
      })
      .catch((err) => { console.error("Error:", err); setLoading(false); });
  }, []);

  // ✅ Convert backend data to chart format
  const data = {
    labels: patients.map((item) => item.month),

    datasets: [
      {
        label: "Patients Visited",
        data: patients.map((item) => item.patients),
        backgroundColor: "#4AA5BE",
        borderRadius: 6,
        barThickness: 40
      }
    ]
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        display: false
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: "#e5e5e5"
        }
      },
      x: {
        grid: {
          display: false
        }
      }
    }
  };

  return (
    <div className="bargraph-container">
      <div className="bargraph-header">
        <h2>Monthly Patients Visited</h2>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : patients.length > 0 ? (
        <Bar data={data} options={options} />
      ) : (
        <p>No data yet</p>
      )}
    </div>
  );
}

export default BarGraph;
