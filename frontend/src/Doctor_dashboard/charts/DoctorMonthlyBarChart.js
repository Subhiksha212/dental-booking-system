import React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend, ChartDataLabels);

function DoctorMonthlyBarChart({ monthlyData }) {
  const data = {
    labels: monthlyData.map((r) => r.month),
    datasets: [
      {
        label: "Patients",
        data: monthlyData.map((r) => r.patients),
        backgroundColor: "#2f8f83",
        borderRadius: 6,
        barThickness: 32,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      datalabels: {
        anchor: "end",
        align: "top",
        color: "#2f3e46",
        font: { weight: "bold", size: 12 },
        formatter: (value) => value,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: "#e5e7eb" },
        ticks: { color: "#6b7280" },
      },
      x: {
        grid: { display: false },
        ticks: { color: "#6b7280" },
      },
    },
  };

  return (
    <div className="doctor-bar-chart-card">
      <h3 className="doctor-chart-title">Monthly Patients ({new Date().getFullYear()})</h3>
      {monthlyData.length === 0 ? (
        <p className="doctor-chart-empty">No data yet</p>
      ) : (
        <div className="doctor-bar-chart-inner">
          <Bar data={data} options={options} />
        </div>
      )}
    </div>
  );
}

export default DoctorMonthlyBarChart;
