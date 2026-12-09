import React from "react";
import "../styles/HodPortal.css";
import PatientPieChart from "../Charts/PatientPieChart";
import TreatmentTypePieChart from "../Charts/TreatmentTypePieChart";
import GenderPieChart from "../Charts/GenderPieChart";
import ReferralStatusPieChart from "../Charts/ReferralStatusPieChart";
import BarGraph from "../Charts/BarGraph";
import PatientTypePieChart from "../Charts/PatientTypePieChart";
const HodPortal = () => {


  return (
    <div className="hod-dashboard">

      <h2 className="dashboard-title">
        HOD Analytics Dashboard
      </h2>

      <div className="dashboard-grid">

     <PatientPieChart />
     <TreatmentTypePieChart />

     <GenderPieChart />
     <ReferralStatusPieChart />
     <PatientTypePieChart/>

      </div>
      <BarGraph/>

    </div>
  );
};

export default HodPortal;
