import React from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import { Pie } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels);

const COLORS = ["#2f8f83", "#4A90E2", "#f59e0b", "#ef4444", "#a78bfa", "#10b981"];

function DoctorPatientCategoryChart({ categories }) {
  const total = categories.reduce((sum, c) => sum + c.value, 0);

  const data = {
    labels: categories.map((c) => c.name),
    datasets: [
      {
        data: categories.map((c) => c.value),
        backgroundColor: categories.map((_, i) => COLORS[i % COLORS.length]),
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
      <h3 className="doctor-chart-title">Patient Category</h3>
      {total === 0 ? (
        <p className="doctor-chart-empty">No data yet</p>
      ) : (
        <Pie data={data} options={options} />
      )}
    </div>
  );
}

export default DoctorPatientCategoryChart;
