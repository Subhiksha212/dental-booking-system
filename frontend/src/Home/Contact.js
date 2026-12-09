import React from "react";
import "./Contact.css";
import { FaPhoneAlt, FaEnvelope, FaMapMarkerAlt } from "react-icons/fa";
import { FaFacebookF, FaTwitter, FaInstagram, FaYoutube } from "react-icons/fa";

function Contact() {
  return (
    <>
<div id="contact"></div>
{/* {/this is the whole contact us container/} */}
<section className="contact-container py-3" > 
   
  {/* {/this is the the large icons container/} */}
<div className="container">
          <div className="row gx-2 gy-2 justify-content-center flex-nowrap contact-cards-row">
             <div className="col-auto d-flex justify-content-center">
              <a href="tel:+9104312258738"
                 className="contact-card card-link"
                 aria-label="Call us">
                <FaPhoneAlt className="contact-icon" />
                <h3>Phone</h3>
              </a>
             </div>
              
                  
              <div className="col-auto d-flex justify-content-center">
                <a href="https://mail.google.com/mail/?view=cm&fs=1&to=srmdental@gmail.com&su=Appointment%20Enquiry"
                   target="_blank"
                    rel="noopener noreferrer"
                    className="contact-card card-link"
                    aria-label="Send email">
                    <FaEnvelope className="contact-icon" />
                    <h3>Email</h3>
                </a>
              </div>
             

              <div className="col-auto d-flex justify-content-center">
                <a href="https://maps.app.goo.gl/KjR1EowTHfJngrq9A"
                   target="_blank"
                    rel="noopener noreferrer"
                    className="contact-card card-link"
                    aria-label="Address">
                    <FaMapMarkerAlt className="contact-icon" />
                    <h3>Address</h3>
                </a>
              </div>
  {/* {/end of large icons container/} */}
 </div>

{/* {/this is the small icons container/} */}
<div className="social-floating d-flex justify-content-center flex-wrap mt-4">
            <div className="social-circle">
              <FaFacebookF />
            </div>

            <div className="social-circle">
              <FaTwitter />
            </div>

            <div className="social-circle">
              <FaInstagram />
            </div>

            <div className="social-circle">
              <FaYoutube />
            </div>
{/* {/end of small icons container/} */}
 </div>

 {/* {/end of whole container/} */}
</div>
</section>
    </>
  );
}

export default Contact;