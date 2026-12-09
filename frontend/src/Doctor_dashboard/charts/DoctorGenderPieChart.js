import React from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import { Pie } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels);

function DoctorGenderPieChart({ male, female, others }) {
  const total = male + female + others;

  const data = {
    labels: ["Male", "Female", "Others"],
    datasets: [
      {
        data: [male, female, others],
        backgroundColor: ["#4A90E2", "#e879a0", "#a78bfa"],
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { position: "right" },
      datalabels: {
        color: "#fff",
        font: { weight: "bold", size: 13 },
        formatter: (value) =>
          total === 0 ? "0%" : ((value / total) * 100).toFixed(1) + "%",
      },
    },
  };

  return (
    <div className="doctor-chart-card">
      <h3 className="doctor-chart-title">Gender Distribution</h3>
      {total === 0 ? (
        <p className="doctor-chart-empty">No data yet</p>
      ) : (
        <Pie data={data} options={options} />
      )}
    </div>
  );
}

export default DoctorGenderPieChart;
