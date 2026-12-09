import React, { useState, useEffect } from "react";
import "./Reviews.css";
import { FaArrowLeft, FaArrowRight, FaStar } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";

function Reviews() {

  const reviewsData = [
    { name: "Udhaya Muthu91", text: "Went here for treating my two and half year daughter in dental sector. Completed the procedure within 15 minutes. Two upper tooth cavities were cleaned and filled within matter of seconds. My kid never cried nor had any trauma. But visiting here is time consuming. No doctor fees was charged but only a nominal amount was charged for the procedure ." },
    { name: "V19BSHA007 G.BASKAR", text: "Very satisfied with the implant treatment. Cost was reasonable and service quality excellent. Doctors communicated clearly and maintained professionalism." },
    { name: "Anitha Kumar", text: "Professional doctors and clean environment. Staff were friendly and supportive. Treatment was smooth and painless." },
    { name: "Rahul S", text: "Modern equipment and advanced technology impressed me. Appointments were handled properly without delay." },
    { name: "Meena R", text: "Doctors explained everything clearly. Procedure was quick and comfortable. Felt completely safe." },
    { name: "Suresh K", text: "Affordable pricing with high-quality service. Strict hygiene maintained. Very happy with results." },
    { name: "Priya D", text: "Best dental care experience. Friendly staff. Treatment done with precision." },
    { name: "Karthik V", text: "Quick appointments and hygienic atmosphere. Excellent follow-up support." },
    { name: "Divya M", text: "Completed braces treatment successfully. Knowledgeable doctors and regular monitoring." },
    { name: "Arun P", text: "Excellent patient care and professional approach. Staff were polite and respectful." },
    { name: "Sneha T", text: "Modern clinic with caring staff. Treatment was smooth and painless." },
    { name: "Manoj L", text: "Implant treatment successful. Calm environment. Highly recommended." }
  ];

  const [cardsPerView, setCardsPerView] = useState(3);
  const [currentSlide, setCurrentSlide] = useState(0);

  // Responsive control
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 768) {
        setCardsPerView(1);
      } else if (window.innerWidth <= 1024) {
        setCardsPerView(2);
      } else {
        setCardsPerView(3);
      }
      setCurrentSlide(0); // reset slide on resize
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const totalSlides = Math.ceil(reviewsData.length / cardsPerView);

  const nextReview = () => {
    if (currentSlide < totalSlides - 1) {
      setCurrentSlide(currentSlide + 1);
    }
  };

  const prevReview = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  return (
    <div className="reviews-section"> 
      <h1 className="reviews-title">Our Reviews</h1>
      <p className="reviews-subtitle">
        Client-approved! Our Google reviews speak for themselves.
      </p>

      <div className="reviews-wrapper">

        <button
          className="arrow-btn arrow-left"
          onClick={prevReview}
          disabled={currentSlide === 0}
        >
          <FaArrowLeft />
        </button>

        <div className="reviews-viewport">
          <div
            className="reviews-container"
            style={{
              transform: `translateX(-${currentSlide * 100}%)`
            }}
          >
            {Array.from({ length: totalSlides }).map((_, slideIndex) => (
              <div
                className="slide"
                key={slideIndex}
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: "30px"
                }}
              >
                {reviewsData
                  .slice(
                    slideIndex * cardsPerView,
                    slideIndex * cardsPerView + cardsPerView
                  )
                  .map((review, index) => (
                    <div className="review-card" key={index}>
                      <div className="google-stars">
                        <FcGoogle />
                        {[...Array(5)].map((_, i) => (
                          <FaStar key={i} className="star-icon" />
                        ))}
                      </div>

                      <p className="review-text">{review.text}</p>

                      <div className="review-author">
                        - {review.name}
                      </div>
                    </div>
                  ))}
              </div>
            ))}
          </div>
        </div>

        <button
          className="arrow-btn arrow-right"
          onClick={nextReview}
          disabled={currentSlide === totalSlides - 1}
        >
          <FaArrowRight />
        </button>
        <div id="Contact"></div>
      </div>
            
    </div>
  );
}

export default Reviews;