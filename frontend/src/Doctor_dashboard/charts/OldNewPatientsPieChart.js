import React from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import { Pie } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels);

function OldNewPatientsPieChart({ oldPatients, newPatients }) {
  const data = {
    labels: ["New Patients", "Old Patients"],
    datasets: [
      {
        data: [newPatients, oldPatients],
        backgroundColor: ["#4A90E2", "#1F4E79"],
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
      <h3>Old vs New Patients</h3>
      <Pie data={data} options={options} />
    </div>
  );
}

export default OldNewPatientsPieChart;
