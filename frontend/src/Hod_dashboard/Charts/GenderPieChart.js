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

function GenderPieChart() {
  const [genderData, setGenderData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/charts/gender")
      .then((json) => {
        if (json.success) setGenderData(json.data);
        setLoading(false);
      })
      .catch((err) => { console.error("Error:", err); setLoading(false); });
  }, []);

  const data = {
    labels: genderData.map((item) => item.name),

    datasets: [
      {
        data: genderData.map((item) => item.value),
        backgroundColor: ["#4A90E2", "#1F4E79", "#81aff0"],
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
      <h3>Gender Basis</h3>

      {loading ? (
        <p>Loading...</p>
      ) : genderData.length > 0 ? (
        <Pie data={data} options={options} />
      ) : (
        <p>No data yet</p>
      )}
    </div>
  );
}

export default GenderPieChart;