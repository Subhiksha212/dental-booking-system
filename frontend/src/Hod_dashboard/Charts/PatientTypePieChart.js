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

function PatientTypePieChart() {
  const [categoryData, setCategoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/charts/patient-category")
      .then((json) => {
        if (json.success) setCategoryData(json.data);
        setLoading(false);
      })
      .catch((err) => { console.error("Error:", err); setLoading(false); });
  }, []);

  const data = {
    labels: categoryData.map((item) => item.title),

    datasets: [
      {
        data: categoryData.map((item) => item.value),
        backgroundColor: [
          "#4A90E2",
          "#1F4E79",
          "#81aff0",
          "#A3C9F9",
          "#2E86C1",
        ],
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
      <h3>Category of Patients</h3>

      {loading ? (
        <p>Loading...</p>
      ) : categoryData.length > 0 ? (
        <Pie data={data} options={options} />
      ) : (
        <p>No data yet</p>
      )}
    </div>
  );
}

export default PatientTypePieChart;