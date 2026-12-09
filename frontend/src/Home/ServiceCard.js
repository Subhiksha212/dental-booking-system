import React, { useState } from "react";
function ServiceCard({ service }) {
  const [showMore, setShowMore] = useState(false);
  return (
    <>
      <div className="service-card text-center shadow-sm border-0 h-100" onClick={() => {setShowMore(true);console.log(showMore)}} >
        <div className="card-body d-flex flex-column align-items-center">
          <img src={service.icon} alt="icon" style={{color:"white"}}/>
          <h5 className="fw-bold">{service.title}</h5>
        </div>
      </div>

      {/* Pop up Modal for More Information */}
      {showMore && (
        <div style={overlayStyle} onClick={() => {setShowMore(false); console.log("From Overlay",showMore);}}>
          <div style={modalStyle} className="modal-animation" onClick={(e)=>{ e.stopPropagation(); console.log("From Modal stopPropagation"); }}>
            
            <div className="serviceImg">
              <h3 className="fw-bold mb-3">{service.title}</h3>
              <img src={service.image}
              alt="service" className=" img-fluid mb-3 rounded"   
              style={{ maxHeight: "250px", objectFit: "cover"}}
              />
            </div>
            
            <h4 className="fw-bold mb-3">{service.Description_heading}</h4>
            <ul>
              {service.Description.map((point, index) => (
                <li key={index} style={{ marginBottom: "8px" }}>
                  {point}
                </li>
              ))}
            </ul>
            <h4 className="fw-bold mb-3 mt-4">{service.moreInfo_heading}</h4>
            <ul>
              {service.moreInfo.map((point, index) => (
                <li key={index} style={{ marginBottom: "8px" }}>
                  {point}
                </li>
              ))}
            </ul>
            <button className="hospital-btn btn mt-3" onClick={() => setShowMore(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default ServiceCard;



const overlayStyle = {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0,0,0,0.6)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10000,
    padding: "15px"
};

const modalStyle = {
  marginTop: "50px",
  background: "white",
  padding: "30px",
  borderRadius: "12px",
  width: "100%",
  maxWidth: "700px",
  maxHeight: "85vh",
  overflowY: "auto",
  scrollBehavior: "smooth",
  boxShadow: "0px 8px 25px rgba(0,0,0,0.6)"
};