import React, { useReducer, useCallback, useState, useRef, useEffect } from 'react';
import PatientInfo from './PatientInfo';
import ComplaintStep from './steps/ComplaintStep';
import DateStep from './steps/DateStep';
import TimeSlotStep from './steps/TimeSlotStep';
import ConfirmationStep from './steps/ConfirmationStep';
import SuccessScreen from './SuccessScreen';
import CancelConfirmation from './CancelConfirmation';
import { API_ORIGIN, authHeaders } from '../utils/api';
import './styles.css';

/* ================= INITIAL STATE ================= */

const initialState = {
  complaints: [],
  selectedDate: '',
  selectedSlot: '',
  showCancelConfirm: false,
  bookingSuccess: false,
};

/* ================= REDUCER ================= */

const bookingReducer = (state, action) => {
  switch (action.type) {
    case 'SET_COMPLAINTS':
      return { ...state, complaints: action.payload };

    case 'SET_DATE':
      return { ...state, selectedDate: action.payload };

    case 'SET_SLOT':
      return { ...state, selectedSlot: action.payload };

    case 'SHOW_CANCEL_CONFIRM':
      return { ...state, showCancelConfirm: true };

    case 'HIDE_CANCEL_CONFIRM':
      return { ...state, showCancelConfirm: false };

    case 'SET_SUCCESS':
      return { ...state, bookingSuccess: true };

    case 'RESET':
      return initialState;

    default:
      return state;
  }
};

/* ================= SAVE TO SERVER ================= */

const saveAppointment = async (appointment) => {
  try {
    const response = await fetch(`${API_ORIGIN}/api/appointments/book-patient`, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(appointment),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Server error");
    return { success: true };
  } catch (error) {
    console.error("SAVE ERROR:", error);
    return { success: false };
  }
};

/* ================= MAIN COMPONENT ================= */

function BookAppointment({ user }) {

  const [state, dispatch] =
    useReducer(bookingReducer, initialState);

  const [complaintDone, setComplaintDone] = useState(false);
  const [timeDone, setTimeDone] = useState(false);

  /* ===== SCROLL REFS ===== */

  const dateRef = useRef(null);
  const timeRef = useRef(null);
  const confirmRef = useRef(null);

  /* ===== APPOINTMENTS ===== */

  const [appointments, setAppointments] = useState([]);

  /* ================= FETCH APPOINTMENTS ================= */

  useEffect(() => {

    if (!state.selectedDate) return;

    fetch(`${API_ORIGIN}/api/appointments/by-date?date=${state.selectedDate}`)
      .then(res => res.json())
      .then(data => setAppointments(Array.isArray(data.data) ? data.data : []))
      .catch(err => console.error("Error loading appointments:", err));

  }, [state.selectedDate]);

  /* ================= HANDLERS ================= */

  const handleComplaintsChange = useCallback((complaint) => {

    const updated = state.complaints.includes(complaint)
      ? state.complaints.filter(c => c !== complaint)
      : [...state.complaints, complaint];

    dispatch({ type: 'SET_COMPLAINTS', payload: updated });

  }, [state.complaints]);

  const handleOtherComplaintChange = useCallback((value) => {

    const filtered = state.complaints.filter(
      c => !c.startsWith('Other:')
    );

    const updated = value
      ? [...filtered, `Other: ${value}`]
      : filtered;

    dispatch({ type: 'SET_COMPLAINTS', payload: updated });

  }, [state.complaints]);

  const handleConfirmBooking = useCallback(async () => {

    const appointment = {
      patient_db_id: user.id,
      appointment_date: state.selectedDate,
      appointment_time: state.selectedSlot,
      complaints: state.complaints,
    };

    const result = await saveAppointment(appointment);

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    if (result.success) {
      dispatch({ type: 'SET_SUCCESS' });
    } else {
      alert("Unable to submit response");
    }

  }, [user, state]);

  const handleCancelBooking = () =>
    dispatch({ type: 'SHOW_CANCEL_CONFIRM' });

  const confirmCancel = () => {
    dispatch({ type: 'RESET' });
    dispatch({ type: 'HIDE_CANCEL_CONFIRM' });
  };

  /* ================= SUCCESS ================= */

  if (state.bookingSuccess) {
    return <SuccessScreen />;
  }

  /* ================= RENDER ================= */

  return (
    <div className="book-appointment-container">

      <div className="main-content">

        <PatientInfo user={user} />

        <div className="form-section">

          {/* ===== COMPLAINT ===== */}

          <div className="step-section">

            <ComplaintStep
              complaints={state.complaints}
              onComplaintsChange={handleComplaintsChange}
              onOtherChange={handleOtherComplaintChange}
            />

            {state.complaints.length > 0 && !complaintDone && (

              <div className="button-group">

                <button
                  className="btn btn-primary"
                  onClick={() => {

                    setComplaintDone(true);

                    setTimeout(() => {
                      dateRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                      });
                    }, 100);

                  }}
                >
                  Continue
                </button>

              </div>

            )}

            <div ref={dateRef}></div>

          </div>

          {/* ===== DATE ===== */}

          {complaintDone && (

            <div className="step-section">

              <DateStep
                selectedDate={state.selectedDate}
                onDateChange={(date) => {

                  dispatch({
                    type: 'SET_DATE',
                    payload: date
                  });

                  setTimeout(() => {

                    timeRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start"
                    });

                  }, 100);

                }}
              />

              <div ref={timeRef}></div>

            </div>

          )}

          {/* ===== TIME ===== */}

          {state.selectedDate && (

            <div className="step-section">

              <TimeSlotStep
                selectedSlot={state.selectedSlot}
                selectedDate={state.selectedDate}
                appointments={appointments}
                onSlotChange={(slot) =>
                  dispatch({
                    type: 'SET_SLOT',
                    payload: slot
                  })
                }
              />

              {state.selectedSlot && !timeDone && (

                <div className="button-group">

                  <button
                    className="btn btn-primary"
                    onClick={() => {

                      setTimeDone(true);

                      setTimeout(() => {
                        confirmRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start"
                        });
                      }, 100);

                    }}
                  >
                    Continue
                  </button>

                </div>

              )}

              <div ref={confirmRef}></div>

            </div>

          )}

          {/* ===== CONFIRM ===== */}

          {timeDone && (

            <div className="step-section">

              <ConfirmationStep
                user={user}
                date={state.selectedDate}
                slot={state.selectedSlot}
                complaints={state.complaints}
              />

              <div className="button-group">

                <button
                  className="btn btn-secondary"
                  onClick={handleCancelBooking}
                >
                  Cancel
                </button>

                <button
                  className="btn btn-primary"
                  onClick={handleConfirmBooking}
                >
                  Submit Request
                </button>

              </div>

            </div>

          )}

        </div>

      </div>

      {state.showCancelConfirm && (

        <CancelConfirmation
          onConfirm={confirmCancel}
          onCancel={() =>
            dispatch({ type: 'HIDE_CANCEL_CONFIRM' })
          }
        />

      )}

    </div>
  );
}

export default BookAppointment;