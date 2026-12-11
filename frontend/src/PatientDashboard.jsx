import { useEffect, useState } from "react";
import "./PatientDashboard.css";

const API_URL = "http://localhost:5000";

function getToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem("vht_session") || "null");
  } catch {
    return null;
  }
}

function PatientDashboard({ onLogout }) {
  const session = getSession();
  const user = session?.user || {};

  const [form, setForm] = useState({
    patientName: user.name || "",
    age: "",
    phone: user.phone || "",
    gender: "",
    bloodGroup: "",
    problem: "",
    symptoms: "",
    medicalHistory: "",
    allergies: "",
    appointmentDate: getToday(),
    doctorId: "",
    appointmentTime: ""
  });

  const [doctors, setDoctors] = useState([]);
  const [bedSummary, setBedSummary] = useState(null);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingBeds, setLoadingBeds] = useState(false);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const selectedDoctor = doctors.find(
    doctor => doctor.id === form.doctorId
  );

  // Load doctors automatically and whenever date changes.
  useEffect(() => {
    loadDoctors(form.appointmentDate);
    loadBeds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm(prev => ({
      ...prev,
      [name]: value,
      ...(name === "appointmentDate"
        ? { doctorId: "", appointmentTime: "" }
        : {}),
      ...(name === "doctorId"
        ? { appointmentTime: "" }
        : {})
    }));

    setError("");
    setSuccess("");
    setReceipt(null);

    if (name === "appointmentDate") {
      loadDoctors(value);
    }
  };

  async function loadDoctors(date) {
    if (!date) return;

    setLoadingDoctors(true);
    setDoctors([]);

    try {
      const response = await fetch(
        `${API_URL}/api/doctors/availability?date=${encodeURIComponent(date)}`
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load doctors.");
      }

      setDoctors(data.doctors || []);
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoadingDoctors(false);
    }
  }

  async function loadBeds() {
    setLoadingBeds(true);

    try {
      const response = await fetch(`${API_URL}/api/beds`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load beds.");
      }

      setBedSummary(data.summary || null);
    } catch (err) {
      console.error("Bed loading error:", err);
      setBedSummary(null);
    } finally {
      setLoadingBeds(false);
    }
  }

  async function loadPatientHistory() {
    if (!user.phone) {
      setError("Patient account mobile number not found. Please login again.");
      return;
    }

    setHistoryLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/appointments/patient/${encodeURIComponent(user.phone)}`
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load appointment history.");
      }

      setHistory(data.appointments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleBooking(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setReceipt(null);

    if (!session?.token) {
      setError("Your login session has expired. Please login again.");
      return;
    }

    if (!selectedDoctor) {
      setError("Please select an available doctor.");
      return;
    }

    if (!form.appointmentTime) {
      setError("Please select an available time slot.");
      return;
    }

    if (!/^\d{10}$/.test(user.phone || "")) {
      setError("Your registered mobile number is invalid. Please login again.");
      return;
    }

    setBooking(true);

    try {
      const response = await fetch(`${API_URL}/api/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: user.name,
          age: Number(form.age),
          phone: user.phone,
          gender: form.gender,
          bloodGroup: form.bloodGroup,
          doctorId: form.doctorId,
          appointmentDate: form.appointmentDate,
          appointmentTime: form.appointmentTime,
          problem: form.problem.trim(),
          symptoms: form.symptoms.trim(),
          medicalHistory: form.medicalHistory.trim(),
          allergies: form.allergies.trim()
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Appointment booking failed.");
      }

      setReceipt(data.receipt || data.appointment);
      setSuccess("Your appointment has been booked successfully!");

      setForm(prev => ({
        ...prev,
        problem: "",
        symptoms: "",
        medicalHistory: "",
        allergies: "",
        doctorId: "",
        appointmentTime: ""
      }));

      await loadDoctors(form.appointmentDate);
      await loadPatientHistory();
    } catch (err) {
      setError(err.message || "Unable to book appointment.");
    } finally {
      setBooking(false);
    }
  }

  async function cancelAppointment(id) {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) {
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/appointments/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "Cancelled" })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to cancel appointment.");
      }

      setSuccess("Appointment cancelled successfully.");
      await loadPatientHistory();
      await loadDoctors(form.appointmentDate);
    } catch (err) {
      setError(err.message);
    }
  }

  function logout() {
    if (typeof onLogout === "function") {
      onLogout();
    } else {
      sessionStorage.removeItem("vht_session");
      window.location.reload();
    }
  }

  function printReceipt() {
    window.print();
  }

  function viewReceipt(appointment) {
    setReceipt(appointment);
    setSuccess("");

    window.setTimeout(() => {
      document.getElementById("booking-receipt")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }, 50);
  }

  const qrPayload = receipt?.bookingId || receipt?.id || "";

  return (
    <div className="patient-dashboard">
      <header className="patient-header no-print">
        <div className="patient-brand">
          <span className="patient-logo">✚</span>
          <div>
            <h2>Viksit Healthcare Technologies</h2>
            <small>Patient Portal</small>
          </div>
        </div>
        <button className="patient-logout" onClick={logout}>Sign Out</button>
      </header>

      <section className="patient-hero no-print">
        <div>
          <span className="patient-tag">Viksit Healthcare Technologies</span>
          <h1>Your Health, Our Priority.</h1>
          <p>Welcome, {user.name || "Patient"}. Find a doctor and book your appointment.</p>
        </div>
        <div className="hero-icon">🏥</div>
      </section>

      <section className="bed-section no-print">
        <div className="section-heading">
          <div>
            <span className="section-tag">HOSPITAL STATUS</span>
            <h2>Bed Availability</h2>
            <p>Current hospital bed occupancy information.</p>
          </div>
          <button className="refresh-button" onClick={loadBeds}>↻ Refresh</button>
        </div>

        {loadingBeds ? (
          <p className="loading-text">Loading bed information...</p>
        ) : bedSummary ? (
          <>
            <div className="bed-grid">
              <div className="bed-card">
                <span className="bed-icon">🛏️</span>
                <div>
                  <p>General Beds</p>
                  <h3>{bedSummary.general?.available ?? 0}</h3>
                  <small>Available out of {bedSummary.general?.total ?? 0}</small>
                </div>
              </div>
              <div className="bed-card">
                <span className="bed-icon">🚑</span>
                <div>
                  <p>ICU Beds</p>
                  <h3>{bedSummary.icu?.available ?? 0}</h3>
                  <small>Available out of {bedSummary.icu?.total ?? 0}</small>
                </div>
              </div>
              <div className="bed-card">
                <span className="bed-icon">🏥</span>
                <div>
                  <p>Total Beds</p>
                  <h3>{bedSummary.totalBeds ?? 0}</h3>
                  <small>Hospital capacity</small>
                </div>
              </div>
              <div className="bed-card">
                <span className="bed-icon">👨‍⚕️</span>
                <div>
                  <p>Occupied Beds</p>
                  <h3>{bedSummary.occupiedBeds ?? 0}</h3>
                  <small>Currently occupied</small>
                </div>
              </div>
            </div>
            <p className="bed-note">
              Bed availability is informational. Actual admission and reservation require hospital confirmation.
            </p>
          </>
        ) : (
          <p className="booking-error">Bed information is currently unavailable.</p>
        )}
      </section>

      <section className="booking-container no-print">
        <div className="section-heading">
          <div>
            <span className="section-tag">ONLINE BOOKING</span>
            <h2>Book Your Appointment</h2>
            <p>Fill in your details to find the right doctor.</p>
          </div>
        </div>

        <form className="booking-form" onSubmit={handleBooking}>
          <div className="form-section">
            <h3><span>01</span> Patient Details</h3>
            <div className="booking-grid">
              <label>
                Patient Name *
                <input value={user.name || ""} readOnly />
              </label>
              <label>
                Age *
                <input type="number" name="age" min="1" max="120"
                  value={form.age} onChange={handleChange} required />
              </label>
              <label>
                Registered Mobile Number *
                <input value={user.phone || ""} readOnly />
              </label>
              <label>
                Gender
                <select name="gender" value={form.gender} onChange={handleChange}>
                  <option value="">Select gender</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </label>
              <label>
                Blood Group
                <select name="bloodGroup" value={form.bloodGroup} onChange={handleChange}>
                  <option value="">Select blood group</option>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(group =>
                    <option key={group} value={group}>{group}</option>
                  )}
                </select>
              </label>
            </div>
          </div>

          <div className="form-section">
            <h3><span>02</span> Health Information</h3>
            <div className="booking-grid">
              <label className="full-width">
                Disease Name / Health Problem *
                <input name="problem" value={form.problem} onChange={handleChange}
                  placeholder="Example: Fever, headache..." required />
              </label>
              <label className="full-width">
                Describe Your Symptoms *
                <textarea name="symptoms" value={form.symptoms} onChange={handleChange}
                  rows="3" required />
              </label>
              <label className="full-width">
                Previous Medical History
                <textarea name="medicalHistory" value={form.medicalHistory}
                  onChange={handleChange} rows="2" />
              </label>
              <label className="full-width">
                Allergies
                <input name="allergies" value={form.allergies} onChange={handleChange} />
              </label>
            </div>
          </div>

          <div className="form-section">
            <h3><span>03</span> Select Date</h3>
            <div className="booking-grid">
              <label>
                Appointment Date *
                <input type="date" name="appointmentDate" min={getToday()}
                  value={form.appointmentDate} onChange={handleChange} required />
              </label>
            </div>

            <div className="doctor-list-heading">
              <h4>Doctors Available on Selected Date</h4>
              <button type="button" className="refresh-button"
                onClick={() => loadDoctors(form.appointmentDate)}>↻ Refresh</button>
            </div>

            {loadingDoctors ? (
              <p className="loading-text">Finding available doctors...</p>
            ) : doctors.length === 0 ? (
              <div className="empty-state">
                <span>🩺</span>
                <h4>No doctors available</h4>
                <p>No doctors have available schedules on this date.</p>
              </div>
            ) : (
              <div className="doctor-grid">
                {doctors.map(doctor => (
                  <button type="button" key={doctor.id}
                    className={`doctor-card ${form.doctorId === doctor.id ? "doctor-selected" : ""}`}
                    disabled={doctor.availableSlots === 0}
                    onClick={() => setForm(prev => ({
                      ...prev, doctorId: doctor.id, appointmentTime: ""
                    }))}>
                    <div className="doctor-card-top">
                      <div className="doctor-avatar">👨‍⚕️</div>
                      <span className={doctor.availableSlots > 0 ? "doctor-status" : "doctor-status unavailable"}>
                        {doctor.availableSlots > 0 ? "Available" : "Fully Booked"}
                      </span>
                    </div>
                    <h4>{doctor.name}</h4>
                    <p className="doctor-specialization">{doctor.specialization}</p>
                    <p>{doctor.qualification}</p>
                    <p>{doctor.experience} years experience</p>
                    <div className="doctor-card-bottom">
                      <strong>₹{doctor.consultationFee}</strong>
                      <small>{doctor.availableSlots} slots available</small>
                    </div>
                    <div className="doctor-hospital">
                      🏥 {doctor.hospitalName || "Viksit Healthcare Technologies"}
                    </div>
                    <small className="doctor-select-hint">
                      {form.doctorId === doctor.id ? "✓ Selected" : "Select this doctor"}
                    </small>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedDoctor && (
            <div className="form-section selected-doctor-section">
              <h3><span>04</span> Doctor & Hospital Details</h3>
              <div className="selected-doctor-info">
                <div><span>Selected Doctor</span><h4>{selectedDoctor.name}</h4></div>
                <div><span>Specialization</span><strong>{selectedDoctor.specialization}</strong></div>
                <div><span>Consultation Fee</span><strong>₹{selectedDoctor.consultationFee}</strong></div>
                <div><span>Hospital</span><strong>{selectedDoctor.hospitalName}</strong></div>
                <div className="full-width">
                  <span>Hospital Address</span>
                  <strong>{selectedDoctor.hospitalAddress || "Address not configured"}</strong>
                </div>
              </div>

              <h4 className="slot-title">Select Available Time Slot *</h4>
              <div className="slot-grid">
                {selectedDoctor.slots?.map(slot => (
                  <button key={slot.time} type="button" disabled={!slot.available}
                    className={`slot-button ${form.appointmentTime === slot.time ? "slot-selected" : ""}`}
                    onClick={() => setForm(prev => ({ ...prev, appointmentTime: slot.time }))}>
                    {slot.displayTime}
                    {!slot.available && <small>Booked</small>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && <div className="booking-error">{error}</div>}
          {success && <div className="booking-success">{success}</div>}

          <button className="booking-submit" type="submit"
            disabled={booking || !selectedDoctor || !form.appointmentTime}>
            {booking ? "Booking Appointment..." : "Confirm Appointment"}
          </button>
          <p className="form-disclaimer">Please verify your details before confirming.</p>
        </form>
      </section>

      {receipt && (
        <section className="receipt-card" id="booking-receipt">
          <div className="receipt-header">
            <div>
              <span className="section-tag">Viksit Healthcare Technologies</span>
              <h2>Appointment Receipt</h2>
            </div>
            <span className="receipt-check">✓</span>
          </div>

          <div className="receipt-confirmed">Appointment {receipt.status || "Pending"}</div>
          <div className="receipt-token">
            <span>Your Token Number</span>
            <strong>#{receipt.token}</strong>
          </div>

          <div className="receipt-details">
            <p><strong>Booking ID:</strong> {receipt.bookingId || receipt.id}</p>
            <p><strong>Patient:</strong> {receipt.patientName}</p>
            <p><strong>Age:</strong> {receipt.age}</p>
            <p><strong>Mobile:</strong> {receipt.phone || receipt.patientPhone}</p>
            <p><strong>Health Problem:</strong> {receipt.problem || receipt.reason || "Not provided"}</p>
            <p><strong>Doctor:</strong> {receipt.doctorName}</p>
            <p><strong>Specialization:</strong> {receipt.specialization || receipt.department}</p>
            <p><strong>Hospital:</strong> {receipt.hospitalName}</p>
            <p><strong>Address:</strong> {receipt.hospitalAddress}</p>
            <p><strong>Date:</strong> {receipt.appointmentDate || receipt.date}</p>
            <p><strong>Time:</strong> {receipt.appointmentTime || receipt.time}</p>
            <p><strong>Consultation Fee:</strong> ₹{receipt.consultationFee ?? "To be confirmed"}</p>
          </div>

          <div className="receipt-qr-area">
            <div>
              <h3>Appointment Verification QR</h3>
              <p>Scan to read the booking reference at the hospital desk.</p>
              <strong>{qrPayload}</strong>
            </div>
            {qrPayload && (
              <img className="receipt-qr"
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=8&data=${encodeURIComponent(`Viksit Healthcare Technologies | Appointment ID: ${qrPayload}`)}`}
                alt="Appointment QR code" />
            )}
          </div>

          <p className="receipt-note">
            This receipt confirms an appointment booking. It is not a payment receipt.
          </p>
          <div className="receipt-actions no-print">
            <button type="button" onClick={printReceipt}>Download / Print PDF</button>
          </div>
        </section>
      )}

      <section className="history-section no-print">
        <div className="section-heading">
          <div>
            <span className="section-tag">YOUR BOOKINGS</span>
            <h2>Appointment History</h2>
            <p>View your previous and upcoming appointments.</p>
          </div>
          <button type="button" className="refresh-button"
            onClick={async () => {
              setShowHistory(true);
              await loadPatientHistory();
            }}>View History</button>
        </div>

        {showHistory && (
          <div className="history-content">
            {historyLoading ? (
              <p>Loading appointment history...</p>
            ) : history.length === 0 ? (
              <p>No appointments found for your account.</p>
            ) : history.map(item => (
              <div className="history-card" key={item.id}>
                <div>
                  <h4>{item.doctorName}</h4>
                  <p>{item.specialization || item.department}</p>
                  <p>{item.appointmentDate || item.date} · {item.appointmentTime || item.time}</p>
                  <p>Booking ID: {item.bookingId || item.id}</p>
                  <p>Token: #{item.token}</p>
                  <span className={`history-status ${(item.status || "").toLowerCase().replace(/\s/g, "-")}`}>
                    {item.status}
                  </span>
                  <button type="button" className="history-receipt-button"
                    onClick={() => viewReceipt(item)}>View / Print Receipt</button>
                </div>
                {!["Cancelled", "Completed", "Rejected"].includes(item.status) && (
                  <button type="button" className="cancel-button"
                    onClick={() => cancelAppointment(item.id)}>Cancel</button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="patient-footer no-print">
        <p>© {new Date().getFullYear()} Viksit Healthcare Technologies</p>
        <small>For medical emergencies, contact your nearest emergency service.</small>
      </footer>
    </div>
  );
}

export default PatientDashboard;