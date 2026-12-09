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

function ReferralStatusPieChart() {
  const [referralData, setReferralData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/charts/referral-status")
      .then((json) => {
        if (json.success) setReferralData(json.data);
        setLoading(false);
      })
      .catch((err) => { console.error("Error:", err); setLoading(false); });
  }, []);

  const data = {
    labels: referralData.map((item) => item.name),

    datasets: [
      {
        data: referralData.map((item) => item.value),
        backgroundColor: ["#F4A261", "#E76F51","#ffae00"],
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
      <h3>Referral Status</h3>

      {loading ? (
        <p>Loading...</p>
      ) : referralData.length > 0 ? (
        <Pie data={data} options={options} />
      ) : (
        <p>No data yet</p>
      )}
    </div>
  );
}

export default ReferralStatusPieChart;