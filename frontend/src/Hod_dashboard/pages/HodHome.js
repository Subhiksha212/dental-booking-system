import { useEffect, useState } from "react";
import "../styles/HodHome.css";
import Sidebar from "../components/Sidebar";
import HodPortal from "../components/HodPortal";
import api from "../../utils/api";

const HodHome = () => {
  const [cards, setCards] = useState([]);

  useEffect(() => {
    api("/kpi")
      .then((json) => {
        if (json.success) {
          // Convert backend object into array of {title, value} for the card UI
          const d = json.data;
          const formatted = [
            { id: 1,  title: "No of Patients",  value: d.total_patients },
            { id: 2,  title: "New Patients",     value: d.new_patients },
            { id: 3,  title: "Old Patients",     value: d.old_patients },
            { id: 4,  title: "Male Patients",    value: d.male_patients },
            { id: 5,  title: "Female Patients",  value: d.female_patients },
            { id: 6,  title: "Other Patients",   value: d.other_patients },
            { id: 7,  title: "Children",         value: d.children },
            { id: 8,  title: "In Patient",       value: d.in_patients },
            { id: 9,  title: "CGHS",             value: d.cghs },
            { id: 10, title: "MLC",              value: d.mlc },
            { id: 11, title: "Referred In",      value: d.referred_in },
            { id: 12, title: "Referred Out",     value: d.referred_out },
            { id: 13, title: "No of Employees",  value: d.employees },
          ];
          setCards(formatted);
        }
      })
      .catch((err) => console.error("Error fetching KPI data:", err));

  }, []);

  return (
    <div className="layout">
      <Sidebar />
      <div className="dashboard">
        <h2 className="dashboard-overview">Dashboard Overview</h2>

        <div className="card-grid">
          {cards.length > 0 ? (
            cards.map((card) => (
              <div className="card" key={card.id}>
                <h4>{card.title}</h4>
                <h2>{card.value}</h2>
              </div>
            ))
          ) : (
            <p>Loading...</p>
          )}
        </div>

        <HodPortal />
      </div>
    </div>
  );
};

export default HodHome;
