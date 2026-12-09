import React, { useEffect, useState } from "react";
import "../styles/HodPortal.css";
import api from "../../utils/api";

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from "chart.js";

import ChartDataLabels from "chartjs-plugin-datalabels";
import { Pie } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels);

function TreatmentTypePieChart() {
  const [treatmentData, setTreatmentData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/charts/treatment-type")
      .then((json) => {
        if (json.success) setTreatmentData(json.data);
        setLoading(false);
      })
      .catch((err) => { console.error("Error:", err); setLoading(false); });
  }, []);

  const data = {
    labels: treatmentData.map((item) => item.name),

    datasets: [
      {
        data: treatmentData.map((item) => item.value),
        backgroundColor: ["#2A9D8F", "#1F7A8C", "#4FB6B2", "#0F4C5C"],
        borderWidth: 1
      }
    ]
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: "right"
      },
      datalabels: {
        color: "#fff",
        font: {
          weight: "bold",
          size: 14
        },
        formatter: (value, context) => {
          const dataArr = context.chart.data.datasets[0].data;
          const total = dataArr.reduce((a, b) => a + b, 0);
          const percentage = ((value / total) * 100).toFixed(1);
          return percentage + "%";
        }
      }
    }
  };

  return (
    <div className="chart-card">
      <h3>Treatment Type</h3>

      {loading ? (
        <p>Loading...</p>
      ) : treatmentData.length > 0 ? (
        <Pie data={data} options={options} />
      ) : (
        <p>No data yet</p>
      )}
    </div>
  );
}

export default TreatmentTypePieChart;