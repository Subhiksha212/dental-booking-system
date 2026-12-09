import React from "react";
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

function OldNewPatientsGraph({ oldPatients, newPatients }) {

  const data = {
    labels: ["New Patients", "Old Patients"],
    datasets: [
      {
        label: "Patients Count",
        data: [newPatients, oldPatients],
        backgroundColor: ["#2f8f83", "#2f8f83"],
        borderRadius: 8,
        barThickness: 60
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
        beginAtZero: true
      }
    }
  };

  return (
    <div className="bargraph-container">
      <div className="bargraph-header">
        <h2>Old vs New Patients</h2>
      </div>

      <Bar data={data} options={options} />
    </div>
  );
}

export default OldNewPatientsGraph;