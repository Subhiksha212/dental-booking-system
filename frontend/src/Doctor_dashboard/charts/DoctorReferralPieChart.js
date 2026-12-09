import React from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import { Pie } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels);

function DoctorReferralPieChart({ referredIn, directWalkin, referredOut }) {
  const total = referredIn + directWalkin + referredOut;

  const data = {
    labels: ["Referred In", "Direct Walk-in", "Referred Out"],
    datasets: [
      {
        data: [referredIn, directWalkin, referredOut],
        backgroundColor: ["#2f8f83", "#f59e0b", "#ef4444"],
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
      <h3 className="doctor-chart-title">Referral Status</h3>
      {total === 0 ? (
        <p className="doctor-chart-empty">No data yet</p>
      ) : (
        <Pie data={data} options={options} />
      )}
    </div>
  );
}

export default DoctorReferralPieChart;
