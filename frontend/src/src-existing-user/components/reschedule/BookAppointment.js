import React, { useReducer, useCallback, useState, useRef } from 'react';
import PatientInfo from './PatientInfo';
import ComplaintStep from './steps/ComplaintStep';
import DateStep from './steps/DateStep';
import TimeSlotStep from './steps/TimeSlotStep';
import ConfirmationStep from './steps/ConfirmationStep';
import SuccessScreen from './SuccessScreen';
import CancelConfirmation from './CancelConfirmation';
import "../reschedule.css";
import { API_ORIGIN, authHeaders } from "../../../utils/api";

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
    let url, method, body;

    if (appointment.appointment_id) {
      // Reschedule: update existing appointment in-place (old slot freed automatically)
      url = `${API_ORIGIN}/api/appointments/${appointment.appointment_id}/reschedule`;
      method = "PUT";
      body = {
        appointment_date: appointment.appointment_date,
        appointment_time: appointment.appointment_time,
      };
    } else {
      // New booking
      url = `${API_ORIGIN}/api/appointments/book-patient`;
      method = "POST";
      body = appointment;
    }

    const response = await fetch(url, {
      method,
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      console.error("Server response error:", data || response.statusText);
      throw new Error(data?.message || "Server error");
    }

    return { success: true, data };
  } catch (error) {
    console.error("SAVE ERROR:", error.message);
    return { success: false, message: error.message };
  }
};

/* ================= MAIN COMPONENT ================= */

function BookAppointment({ user, onBackToAppointments, onBack, doctorId, doctorName, appointmentId }) {
  const [state, dispatch] =
    useReducer(bookingReducer, initialState);

  const [complaintDone, setComplaintDone] = useState(false);
  const [timeDone, setTimeDone] = useState(false);

  /* ===== SCROLL REFS ===== */
  const dateRef = useRef(null);
  const timeRef = useRef(null);
  const confirmRef = useRef(null);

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
      patient_db_id: localStorage.getItem("patientDbId"),
      appointment_date: state.selectedDate,
      appointment_time: state.selectedSlot,
      complaints: state.complaints,
      ...(doctorId ? { doctor_id: doctorId } : {}),
      ...(appointmentId ? { appointment_id: appointmentId } : {}),
    };

    const result = await saveAppointment(appointment);

    if (result.success) {
      dispatch({ type: 'SET_SUCCESS' });
    } else {
      alert(result.message || "Unable to submit response");
    }
  }, [state, doctorId, appointmentId]);

  const handleCancelBooking = () =>
    dispatch({ type: 'SHOW_CANCEL_CONFIRM' });

  const confirmCancel = () => {
    dispatch({ type: 'RESET' });
    dispatch({ type: 'HIDE_CANCEL_CONFIRM' });
  };

  /* ================= SUCCESS ================= */

  if (state.bookingSuccess) {
    return (
      <SuccessScreen
        onDone={() => {
          const cb = onBackToAppointments || onBack;
          if (cb) cb();
          else window.location.reload();
        }}
      />
    );
  }

  /* ================= RENDER ================= */

  return (
    <div className="book-appointment-container">
      <div className="main-content">

        <PatientInfo user={user} />

        {doctorId && (
          <div style={{background:'#f0fff4',border:'1px solid #4caf93',borderRadius:'8px',padding:'12px 16px',marginBottom:'20px',fontSize:'14px'}}>
            <strong>Assigned Doctor:</strong> {doctorName || 'Doctor'} &nbsp;|&nbsp; <em style={{color:'#64748b'}}>Doctor cannot be changed</em>
          </div>
        )}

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
          </div>

          {/* ===== DATE ===== */}
          {complaintDone && (
            <div className="step-section" ref={dateRef}>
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
            </div>
          )}

          {/* ===== TIME ===== */}
          {state.selectedDate && (
            <div className="step-section" ref={timeRef}>
              <TimeSlotStep
                selectedSlot={state.selectedSlot}
                selectedDate={state.selectedDate}
                onSlotChange={(slot) =>
                  dispatch({
                    type: 'SET_SLOT',
                    payload: slot
                  })
                }
                doctorId={doctorId}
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
            </div>
          )}

          {/* ===== CONFIRM ===== */}
          {timeDone && (
            <div className="step-section" ref={confirmRef}>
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