import React, { useEffect, useState } from "react";
import "../styles/DoctorHome.css";
import DoctorSidebar from "../components/DoctorSidebar";
import api from "../../utils/api";
import ApprovedRedoPieChart from "../charts/ApprovedRedoPieChart";
import OldNewPatientsPieChart from "../charts/OldNewPatientsPieChart";
import DoctorGenderPieChart from "../charts/DoctorGenderPieChart";
import DoctorReferralPieChart from "../charts/DoctorReferralPieChart";
import DoctorPatientCategoryChart from "../charts/DoctorPatientCategoryChart";
import DoctorMonthlyBarChart from "../charts/DoctorMonthlyBarChart";

const DoctorHome = () => {
  const [cards, setCards] = useState([]);
  const [doctorInfo, setDoctorInfo] = useState({});
  const [chartData, setChartData] = useState(null);

  useEffect(() => {
    api("/doctor/home")
      .then((json) => {
        if (!json.success) return;
        const { doctor, stats, charts } = json.data;
        setDoctorInfo(doctor);
        setCards([
          { title: "No of Patients", value: stats.total_patients },
          { title: "New Patients",   value: stats.new_patients },
          { title: "Old Patients",   value: stats.old_patients },
          { title: "Male",           value: stats.male },
          { title: "Female",         value: stats.female },
          { title: "Others",         value: stats.others },
          { title: "Approved",       value: stats.approved },
          { title: "Redo",           value: stats.redo },
        ]);
        setChartData({ stats, charts });
      })
      .catch((err) => console.error("Error loading dashboard:", err));
  }, []);

  return (
    <div className="layout">
      <DoctorSidebar />

      <div className="dashboard">
        <div className="dashboard-header">
          <h2 className="dashboard-overview">Dashboard Overview</h2>
          <div className="doctor-profile">
            <h3>{doctorInfo.name}</h3>
            <p>{doctorInfo.department}</p>
          </div>
        </div>

        <div className="card-grid">
          {cards.length > 0 ? (
            cards.map((card, index) => (
              <div className="card" key={index}>
                <h4>{card.title}</h4>
                <h2>{card.value}</h2>
              </div>
            ))
          ) : (
            <p>Loading...</p>
          )}
        </div>

        {chartData && (
          <div className="doctor-analytics-section">
            <h3 className="doctor-analytics-title">Analytics</h3>
            <div className="doctor-charts-grid">
              <ApprovedRedoPieChart
                approved={chartData.stats.approved}
                redo={chartData.stats.redo}
              />
              <OldNewPatientsPieChart
                newPatients={chartData.stats.new_patients}
                oldPatients={chartData.stats.old_patients}
              />
              <DoctorGenderPieChart
                male={chartData.stats.male}
                female={chartData.stats.female}
                others={chartData.stats.others}
              />
              <DoctorReferralPieChart
                referredIn={chartData.charts.referral.referred_in}
                directWalkin={chartData.charts.referral.direct_walkin}
                referredOut={chartData.charts.referral.referred_out}
              />
              {chartData.charts.categories.length > 0 && (
                <DoctorPatientCategoryChart categories={chartData.charts.categories} />
              )}
            </div>
            <DoctorMonthlyBarChart monthlyData={chartData.charts.monthly} />
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorHome;
