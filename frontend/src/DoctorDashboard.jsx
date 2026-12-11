import { useEffect, useMemo, useState } from "react";
import "./DoctorDashboard.css";

const API_URL = "http://localhost:5000/api";

function DoctorDashboard() {
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [activeTab, setActiveTab] = useState("Overview");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  const today = new Date().toLocaleDateString("en-CA");

  const showMessage = (text, type = "info") => {
    setMessage(text);
    setMessageType(type);
  };

  // LOAD DOCTOR AND APPOINTMENTS
  const loadDashboard = async () => {
    setLoading(true);

    try {
      const [doctorResponse, appointmentResponse] = await Promise.all([
        fetch(`${API_URL}/doctors`),
        fetch(`${API_URL}/appointments`)
      ]);

      const doctorData = await doctorResponse.json();
      const appointmentData = await appointmentResponse.json();

      if (!doctorResponse.ok || !doctorData.success) {
        throw new Error("Could not load doctor profile.");
      }

      if (!appointmentResponse.ok || !appointmentData.success) {
        throw new Error("Could not load appointments.");
      }

      const doctorList = doctorData.doctors || [];

      // Current demo login is connected to the first registered doctor.
      const currentDoctor =
        doctorList.find(item => item.id === "DOC-001") ||
        doctorList[0] ||
        null;

      setDoctor(currentDoctor);

      const formatted = (appointmentData.appointments || [])
        .filter(item =>
          !currentDoctor || item.doctorId === currentDoctor.id
        )
        .map(item => ({
          ...item,
          id: String(item.id),
          diagnosis: item.diagnosis || "",
          prescription: item.prescription || "",
          notes: item.notes || "",
          problem: item.problem || "",
          symptoms: item.symptoms || "",
          medicalHistory: item.medicalHistory || "",
          allergies: item.allergies || "",
          status: item.status || "Confirmed"
        }));

      setAppointments(formatted);
      setMessage("");
    } catch (error) {
      showMessage(
        error.message || "Backend connection failed.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // UPDATE APPOINTMENT FORM
  const updateAppointment = (id, field, value) => {
    setAppointments(previous =>
      previous.map(item =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
    setMessage("");
  };

  // SAVE PRESCRIPTION
  const savePrescription = async appointment => {
    if (
      !appointment.diagnosis.trim() ||
      !appointment.prescription.trim()
    ) {
      showMessage(
        "Diagnosis aur prescription dono enter karo.",
        "error"
      );
      return;
    }

    setSavingId(appointment.id);

    try {
      const response = await fetch(
        `${API_URL}/appointments/${appointment.id}/prescription`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            diagnosis: appointment.diagnosis.trim(),
            prescription: appointment.prescription.trim(),
            notes: appointment.notes.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Prescription could not be saved.");
      }

      setAppointments(previous =>
        previous.map(item =>
          item.id === appointment.id
            ? {
                ...item,
                diagnosis: data.appointment.diagnosis,
                prescription: data.appointment.prescription,
                notes: data.appointment.notes || ""
              }
            : item
        )
      );

      showMessage(
        `Prescription saved for ${appointment.patientName}.`,
        "success"
      );
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setSavingId(null);
    }
  };

  // UPDATE APPOINTMENT STATUS
  const updateStatus = async (id, status) => {
    setUpdatingId(id);

    try {
      const response = await fetch(
        `${API_URL}/appointments/${id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Status update failed.");
      }

      setAppointments(previous =>
        previous.map(item =>
          item.id === id
            ? { ...item, status: data.appointment.status }
            : item
        )
      );

      showMessage(`Appointment status changed to ${status}.`, "success");
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setUpdatingId(null);
    }
  };

  // TOGGLE DOCTOR AVAILABILITY
  const toggleAvailability = async () => {
    if (!doctor) {
      showMessage("Doctor profile not found.", "error");
      return;
    }

    setAvailabilityLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/doctors/${doctor.id}/availability`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ available: !doctor.available })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Availability update failed.");
      }

      setDoctor(data.doctor);
      showMessage("Doctor availability updated.", "success");
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setAvailabilityLoading(false);
    }
  };

  // FILTER APPOINTMENTS
  const visibleAppointments = useMemo(() => {
    return appointments.filter(item => {
      const name = (item.patientName || "").toLowerCase();
      const phone = item.phone || "";
      const query = search.toLowerCase();

      const matchesSearch =
        name.includes(query) || phone.includes(search);

      const matchesStatus =
        filter === "All" || item.status === filter;

      const matchesDate =
        !dateFilter || item.appointmentDate === dateFilter;

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [appointments, search, filter, dateFilter]);

  const todayAppointments = appointments.filter(
    item => item.appointmentDate === today
  );

  const waiting = appointments.filter(
    item => ["Waiting", "Confirmed", "In Progress"].includes(item.status)
  ).length;

  const completed = appointments.filter(
    item => item.status === "Completed"
  ).length;

  const uniquePatients = [
    ...new Map(appointments.map(item => [item.phone, item])).values()
  ];

  const getStatusClass = status => {
    if (status === "Completed") return "status-completed";
    if (status === "Cancelled") return "status-cancelled";
    if (status === "In Progress") return "status-progress";
    return "status-waiting";
  };

  return (
    <div className="doctor-page">

      {/* NAVBAR */}
      <header className="doctor-navbar">
        <div className="doctor-brand">
          <span className="doctor-logo">✚</span>
          <div>
            <h2>Viksit Healthcare Technologies</h2>
            <small>Hospital Management System</small>
          </div>
        </div>

        <span className="doctor-portal-title">Doctor Portal</span>

        <div className="doctor-nav-actions">
          <button
            className="doctor-home-button"
            onClick={() => window.location.href = "/"}
          >
            Home
          </button>

          <button
            className="signout-button"
            onClick={() => window.location.reload()}
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="doctor-main">

        {/* PROFILE HEADING */}
        <section className="doctor-heading">
          <div className="doctor-profile-heading">
            <div className="doctor-profile-avatar">👨‍⚕️</div>

            <div>
              <p className="doctor-label">DOCTOR WORKSPACE</p>
              <h1>{doctor?.name || "Loading Doctor..."}</h1>
              <p className="doctor-specialty">
                {doctor?.specialization || "Specialization"}
              </p>
              <p className="doctor-qualification">
                {doctor?.qualification || ""}
                {doctor?.experience !== undefined
                  ? ` · ${doctor.experience} years experience`
                  : ""}
              </p>
            </div>
          </div>

          <button
            className={`availability-button ${
              doctor?.available ? "is-available" : "is-unavailable"
            }`}
            onClick={toggleAvailability}
            disabled={availabilityLoading || !doctor}
          >
            ● {availabilityLoading
              ? "Updating..."
              : doctor?.available
              ? "Available"
              : "Unavailable"}
          </button>
        </section>

        {/* NAVIGATION TABS */}
        <nav className="doctor-tabs">
          {["Overview", "Appointments", "Patients", "My Profile"].map(tab => (
            <button
              key={tab}
              className={activeTab === tab ? "active-tab" : ""}
              onClick={() => {
                setActiveTab(tab);
                setMessage("");
              }}
            >
              {tab === "Overview" && "▦ "}
              {tab === "Appointments" && "▣ "}
              {tab === "Patients" && "♙ "}
              {tab === "My Profile" && "⚙ "}
              {tab}
            </button>
          ))}
        </nav>

        {/* MESSAGES */}
        {message && (
          <div className={`dashboard-message ${messageType}`}>
            {message}
          </div>
        )}

        {loading ? (
          <div className="doctor-loading">Loading Doctor Dashboard...</div>
        ) : (
          <>
            {/* OVERVIEW */}
            {activeTab === "Overview" && (
              <>
                <section className="stats-grid">
                  <article className="stat-card">
                    <span>Today's Appointments</span>
                    <strong>{todayAppointments.length}</strong>
                  </article>

                  <article className="stat-card">
                    <span>Waiting / Confirmed</span>
                    <strong>{waiting}</strong>
                  </article>

                  <article className="stat-card">
                    <span>Completed</span>
                    <strong>{completed}</strong>
                  </article>

                  <article className="stat-card">
                    <span>Total Patients</span>
                    <strong>{uniquePatients.length}</strong>
                  </article>
                </section>

                <section className="doctor-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Today's Schedule</h2>
                      <p>Your appointments scheduled for today.</p>
                    </div>
                    <button onClick={() => setActiveTab("Appointments")}>
                      View All
                    </button>
                  </div>

                  {todayAppointments.length === 0 ? (
                    <div className="doctor-empty">
                      No appointments scheduled for today.
                    </div>
                  ) : (
                    <div className="appointment-list">
                      {todayAppointments.map(item => (
                        <article className="mini-appointment" key={item.id}>
                          <div className="mini-time">
                            {item.appointmentTime}
                          </div>
                          <div className="mini-info">
                            <strong>{item.patientName}</strong>
                            <span>{item.problem || "Health problem not provided"}</span>
                          </div>
                          <span className={`status-badge ${getStatusClass(item.status)}`}>
                            {item.status}
                          </span>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <section className="doctor-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Quick Information</h2>
                      <p>Your professional and hospital details.</p>
                    </div>
                  </div>

                  <div className="profile-info-grid">
                    <div><span>Specialization</span><strong>{doctor?.specialization || "Not set"}</strong></div>
                    <div><span>Qualification</span><strong>{doctor?.qualification || "Not set"}</strong></div>
                    <div><span>Experience</span><strong>{doctor?.experience ?? 0} years</strong></div>
                    <div><span>Consultation Fee</span><strong>₹{doctor?.consultationFee ?? 0}</strong></div>
                    <div><span>Hospital</span><strong>{doctor?.hospitalName || "Not configured"}</strong></div>
                    <div><span>Hospital Address</span><strong>{doctor?.hospitalAddress || "Not configured"}</strong></div>
                  </div>
                </section>
              </>
            )}

            {/* APPOINTMENTS */}
            {activeTab === "Appointments" && (
              <section className="doctor-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Appointment Management</h2>
                    <p>Review patient details and manage consultations.</p>
                  </div>
                  <button onClick={loadDashboard}>↻ Refresh</button>
                </div>

                <div className="appointment-tools">
                  <input
                    type="search"
                    placeholder="Search patient name or phone..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />

                  <select value={filter} onChange={e => setFilter(e.target.value)}>
                    <option value="All">All Statuses</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Waiting">Waiting</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>

                  <input
                    type="date"
                    value={dateFilter}
                    onChange={e => setDateFilter(e.target.value)}
                    aria-label="Filter by appointment date"
                  />

                  <button
                    className="clear-filter-button"
                    onClick={() => {
                      setSearch("");
                      setFilter("All");
                      setDateFilter("");
                    }}
                  >
                    Clear
                  </button>
                </div>

                {visibleAppointments.length === 0 ? (
                  <div className="doctor-empty">No appointments found.</div>
                ) : (
                  <div className="appointment-list">
                    {visibleAppointments.map(appointment => (
                      <article className="appointment-card" key={appointment.id}>

                        <div className="patient-row">
                          <div className="token-number">
                            #{appointment.token ?? "—"}
                          </div>

                          <div className="patient-info">
                            <h3>{appointment.patientName}</h3>
                            <p>
                              {appointment.age} years · {appointment.phone}
                              {appointment.gender ? ` · ${appointment.gender}` : ""}
                            </p>
                            <p>
                              {appointment.appointmentDate || "Date not recorded"}
                              {" · "}
                              {appointment.appointmentTime}
                            </p>
                          </div>

                          <span className={`status-badge ${getStatusClass(appointment.status)}`}>
                            {appointment.status}
                          </span>
                        </div>

                        {/* PATIENT HEALTH DETAILS */}
                        <div className="patient-health-section">
                          <h4>Patient Health Information</h4>

                          <div className="health-info-grid">
                            <div className="health-info-item">
                              <span>Disease / Health Problem</span>
                              <strong>{appointment.problem || "Not provided"}</strong>
                            </div>

                            <div className="health-info-item">
                              <span>Blood Group</span>
                              <strong>{appointment.bloodGroup || "Not provided"}</strong>
                            </div>

                            <div className="health-info-item full-health-width">
                              <span>Symptoms</span>
                              <p>{appointment.symptoms || "No symptoms provided."}</p>
                            </div>

                            <div className="health-info-item">
                              <span>Previous Medical History</span>
                              <p>{appointment.medicalHistory || "No history provided."}</p>
                            </div>

                            <div className="health-info-item">
                              <span>Known Allergies</span>
                              <p>{appointment.allergies || "No allergies reported."}</p>
                            </div>
                          </div>
                        </div>

                        {/* HOSPITAL DETAILS */}
                        <div className="appointment-hospital">
                          <strong>Hospital:</strong> {appointment.hospitalName || "Not configured"}
                          <br />
                          <strong>Address:</strong> {appointment.hospitalAddress || "Not configured"}
                          <br />
                          <strong>Consultation Fee:</strong> ₹{appointment.consultationFee ?? "—"}
                        </div>

                        {/* PRESCRIPTION FORM */}
                        <div className="patient-record">
                          <label>
                            Doctor's Diagnosis *
                            <input
                              value={appointment.diagnosis}
                              onChange={e =>
                                updateAppointment(appointment.id, "diagnosis", e.target.value)
                              }
                              placeholder="Enter diagnosis after examination"
                            />
                          </label>

                          <label>
                            Prescription *
                            <textarea
                              value={appointment.prescription}
                              onChange={e =>
                                updateAppointment(appointment.id, "prescription", e.target.value)
                              }
                              placeholder="Medicine name, dosage, frequency and duration"
                              rows={4}
                            />
                          </label>

                          <label>
                            Consultation Notes
                            <textarea
                              value={appointment.notes}
                              onChange={e =>
                                updateAppointment(appointment.id, "notes", e.target.value)
                              }
                              placeholder="Examination findings, advice and instructions"
                              rows={3}
                            />
                          </label>
                        </div>

                        <div className="appointment-actions">
                          <button
                            className="prescription-button"
                            onClick={() => savePrescription(appointment)}
                            disabled={savingId === appointment.id || updatingId === appointment.id}
                          >
                            {savingId === appointment.id ? "Saving..." : "Save Prescription"}
                          </button>

                          {appointment.status !== "In Progress" &&
                           appointment.status !== "Completed" &&
                           appointment.status !== "Cancelled" && (
                            <button
                              className="progress-button"
                              onClick={() => updateStatus(appointment.id, "In Progress")}
                              disabled={updatingId === appointment.id}
                            >
                              Start Consultation
                            </button>
                          )}

                          {appointment.status !== "Completed" &&
                           appointment.status !== "Cancelled" && (
                            <button
                              className="complete-button"
                              onClick={() => updateStatus(appointment.id, "Completed")}
                              disabled={updatingId === appointment.id}
                            >
                              Mark Completed
                            </button>
                          )}

                          {appointment.status !== "Cancelled" &&
                           appointment.status !== "Completed" && (
                            <button
                              className="cancel-appointment-button"
                              onClick={() => updateStatus(appointment.id, "Cancelled")}
                              disabled={updatingId === appointment.id}
                            >
                              Cancel Appointment
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* PATIENT RECORDS */}
            {activeTab === "Patients" && (
              <section className="doctor-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Patient Records</h2>
                    <p>Patients who have booked appointments with you.</p>
                  </div>
                </div>

                <div className="appointment-tools">
                  <input
                    type="search"
                    placeholder="Search patient name or phone..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>

                <div className="patient-directory">
                  {uniquePatients
                    .filter(patient =>
                      (patient.patientName || "").toLowerCase().includes(search.toLowerCase()) ||
                      (patient.phone || "").includes(search)
                    )
                    .map(patient => {
                      const records = appointments.filter(
                        item => item.phone === patient.phone
                      );

                      return (
                        <article className="directory-card" key={patient.phone}>
                          <div className="directory-avatar">👤</div>
                          <div className="directory-main">
                            <h3>{patient.patientName}</h3>
                            <p>{patient.age} years · {patient.phone}</p>
                            <p>{records.length} appointment(s)</p>
                            <div className="directory-history">
                              {records.map(record => (
                                <div key={record.id}>
                                  <span>{record.appointmentDate || "Date unavailable"}</span>
                                  <strong>{record.problem || "Health problem not provided"}</strong>
                                  <small>{record.diagnosis || "Diagnosis not recorded"}</small>
                                </div>
                              ))}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                </div>

                {uniquePatients.length === 0 && (
                  <div className="doctor-empty">No patient records found.</div>
                )}
              </section>
            )}

            {/* PROFILE */}
            {activeTab === "My Profile" && (
              <section className="doctor-panel">
                <div className="panel-heading">
                  <div>
                    <h2>My Professional Profile</h2>
                    <p>Your registered doctor and hospital information.</p>
                  </div>
                </div>

                {doctor ? (
                  <>
                    <div className="profile-info-grid">
                      <div><span>Doctor Name</span><strong>{doctor.name}</strong></div>
                      <div><span>Doctor ID</span><strong>{doctor.id}</strong></div>
                      <div><span>Specialization</span><strong>{doctor.specialization}</strong></div>
                      <div><span>Qualification</span><strong>{doctor.qualification}</strong></div>
                      <div><span>Experience</span><strong>{doctor.experience} years</strong></div>
                      <div><span>Consultation Fee</span><strong>₹{doctor.consultationFee}</strong></div>
                      <div><span>Hospital Name</span><strong>{doctor.hospitalName || "Not configured"}</strong></div>
                      <div><span>Hospital Address</span><strong>{doctor.hospitalAddress || "Not configured"}</strong></div>
                      <div><span>Working Days</span><strong>{doctor.availableDays?.join(", ") || "Not configured"}</strong></div>
                      <div><span>Working Hours</span><strong>{doctor.startTime} – {doctor.endTime}</strong></div>
                      <div><span>Current Availability</span><strong>{doctor.available ? "Available" : "Unavailable"}</strong></div>
                    </div>

                    <p className="profile-edit-note">
                      Profile details and working schedule are managed by the Hospital Admin.
                    </p>
                  </>
                ) : (
                  <div className="doctor-empty">Doctor profile not found.</div>
                )}
              </section>
            )}
          </>
        )}

        <div className="doctor-footer">
          <p>Viksit Healthcare Technologies Doctor Portal</p>
          <small>
            Patient information is displayed from appointment records.
            Verify patient details before making clinical decisions.
          </small>
        </div>
      </main>
    </div>
  );
}

export default DoctorDashboard;