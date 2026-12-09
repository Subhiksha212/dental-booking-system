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

function PatientPieChart() {
  const [patientData, setPatientData] = useState([]);

  useEffect(() => {
    api("/charts/patient-distribution")
      .then((json) => {
        if (json.success) setPatientData(json.data);
      })
      .catch((err) => console.error("Error:", err));
  }, []);

  const data = {
    labels: patientData.map((item) => item.name),

    datasets: [
      {
        data: patientData.map((item) => item.value),
        backgroundColor: ["#5FAF6A", "#1B4332"],
        borderWidth: 2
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
      <h3>Patient Distribution</h3>

      {patientData.length > 0 ? (
        <Pie data={data} options={options} />
      ) : (
        <p>Loading...</p>
      )}
    </div>
  );
}

export default PatientPieChart;