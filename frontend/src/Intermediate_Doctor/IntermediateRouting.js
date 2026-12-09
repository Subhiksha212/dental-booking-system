import React from "react";
import { Routes, Route } from "react-router-dom";
import IntermediateDashboard from "./pages/IntermediateDashboard";
import IntermediatePendingList from "./pages/IntermediatePendingList";
import IntermediateCasesheetView from "./pages/IntermediateCasesheetView";
import IntermediateConsulting from "./pages/IntermediateConsulting";

function IntermediateRouting() {
  return (
    <Routes>
      <Route path="/" element={<IntermediateDashboard />} />
      <Route path="/pending" element={<IntermediatePendingList />} />
      <Route path="/review/:casesheetId" element={<IntermediateCasesheetView />} />
      <Route path="/consulting" element={<IntermediateConsulting />} />
    </Routes>
  );
}

export default IntermediateRouting;
