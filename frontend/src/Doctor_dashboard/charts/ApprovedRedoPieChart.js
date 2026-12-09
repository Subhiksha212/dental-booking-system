import React from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import { Pie } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels);

function ApprovedRedoPieChart({ approved, redo }) {
  const data = {
    labels: ["Approved", "Redo"],
    datasets: [
      {
        data: [approved, redo],
        backgroundColor: ["#22c55e", "#ef4444"],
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
        font: { weight: "bold", size: 14 },
        formatter: (value, context) => {
          const total = context.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
          return total === 0 ? "0%" : ((value / total) * 100).toFixed(1) + "%";
        },
      },
    },
  };

  return (
    <div className="chart-card">
      <h3>Approved vs Redo</h3>
      <Pie data={data} options={options} />
    </div>
  );
}

export default ApprovedRedoPieChart;
