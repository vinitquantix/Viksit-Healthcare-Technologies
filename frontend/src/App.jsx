import { useEffect, useState } from "react";
import PatientDashboard from "./PatientDashboard";
import DoctorDashboard from "./DoctorDashboard";
import AdminDashboard from "./AdminDashboard";
import OperationsPanel from "./OperationsPanel";
import AmbulanceRequest from "./AmbulanceRequest";
import "./App.css";

const API = "http://localhost:5000/api";

const services = [
  ["🩺", "Doctor Consultation", "Connect with qualified doctors and book a convenient appointment."],
  ["📅", "Easy Appointments", "Choose a doctor, date and available time slot online."],
  ["🛏️", "Bed Availability", "View general and ICU bed availability at the hospital."],
  ["💊", "Digital Prescriptions", "Access prescriptions provided by your consulting doctor."],
  ["🩸", "Blood Bank", "Hospital blood-stock coordination and availability information."],
  ["🚑", "Ambulance Booking", "Request ambulance assistance through the hospital desk."]
];

function App() {
  const [role, setRole] = useState("Patient");
  const [mode, setMode] = useState("login");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [patientName, setPatientName] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [phone, setPhone] = useState("");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [recoveryResult, setRecoveryResult] = useState("");
  const [session, setSession] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // ---------------- RESTORE SESSION ----------------

  useEffect(() => {
    const saved = sessionStorage.getItem("vht_session");

    if (saved) {
      try {
        setSession(JSON.parse(saved));
      } catch {
        sessionStorage.removeItem("vht_session");
      }
    }
  }, []);

  // ---------------- AUTHORIZATION TOKEN ----------------

  useEffect(() => {
    if (window.__vhtFetchPatched) return;

    const originalFetch = window.fetch.bind(window);

    window.fetch = (resource, options = {}) => {
      const url =
        typeof resource === "string"
          ? resource
          : resource?.url || "";

      if (url.startsWith("http://localhost:5000/api/")) {
        const saved = sessionStorage.getItem("vht_session");

        let token = "";

        try {
          token = saved ? JSON.parse(saved).token : "";
        } catch {}

        if (token) {
          const headers = new Headers(
            options.headers ||
            (resource instanceof Request ? resource.headers : undefined)
          );

          headers.set("Authorization", `Bearer ${token}`);

          options = {
            ...options,
            headers
          };
        }
      }

      return originalFetch(resource, options);
    };

    window.__vhtFetchPatched = true;
  }, []);

  // ---------------- GO TO LOGIN ----------------

  const goLogin = (selected = "Patient") => {
    setRole(selected);
    setMode("login");
    setMessage("");

    document
      .getElementById("portal")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  // ---------------- LOGIN AND REGISTRATION ----------------

  async function submitAuth(e) {
    e.preventDefault();

    setBusy(true);
    setMessage("");

    try {
      let endpoint = "";
      let body = {};

      // PATIENT REGISTRATION
      if (mode === "register") {
        endpoint = "/auth/register";

        body = {
          name: patientName,
          email,
          phone,
          dob,
          password,
          recoveryKey
        };
      }

      // HOSPITAL ADMIN LOGIN
      else if (role === "Hospital Admin") {
        endpoint = "/auth/admin/login";

        body = {
          loginId: identifier,
          password
        };
      }

      // DOCTOR LOGIN
      else if (role === "Doctor") {
        endpoint = "/auth/doctor/login";

        body = {
          loginId: identifier,
          password
        };
      }

      // PATIENT LOGIN
      else {
        endpoint = "/auth/login";

        body = {
          phone: identifier,
          password
        };
      }

      const response = await fetch(API + endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to login.");
      }

      const next = {
        token: data.token,
        user: {
          ...data.user,
          role:
            data.user.role === "admin"
              ? "Hospital Admin"
              : data.user.role === "doctor"
              ? "Doctor"
              : "Patient"
        }
      };

      sessionStorage.setItem(
        "vht_session",
        JSON.stringify(next)
      );

      setSession(next);

    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  // ---------------- PATIENT PASSWORD RECOVERY ----------------

  async function submitRecovery(e) {
    e.preventDefault();

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch(
        API + "/auth/patient/recover",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            phone: identifier,
            dob,
            recoveryKey,
            newPassword
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Password reset failed."
        );
      }

      setMessage(
        data.message || "Password reset successfully."
      );

      setMode("login");
      setPassword("");
      setRecoveryKey("");
      setNewPassword("");

    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  // ---------------- LOGOUT ----------------

  const logout = () => {
    sessionStorage.removeItem("vht_session");

    setSession(null);
    setPassword("");
    setIdentifier("");
  };

  // ---------------- DASHBOARD ROUTING ----------------

  if (session?.user?.role === "Hospital Admin") {
    return (
      <>
        <AdminDashboard onLogout={logout} />
        <OperationsPanel />
      </>
    );
  }

  if (session?.user?.role === "Doctor") {
    return (
      <>
        <DoctorDashboard onLogout={logout} />
        <button
          className="floating-logout"
          onClick={logout}
        >
          Sign out
        </button>
      </>
    );
  }

  if (session?.user?.role === "Patient") {
  return (
    <>
      <PatientDashboard onLogout={logout} />
      <AmbulanceRequest patient={session.user} />
      <button
        className="floating-logout"
        onClick={logout}
      >
        Sign out
      </button>
    </>
  );
}

  // ---------------- MAIN WEBSITE ----------------

  return (
    <div className="vht-site">

      {/* NAVBAR */}

      <header className="site-nav">
        <a className="brand" href="#home">
          <span className="brand-mark">✚</span>

          <span>
            Viksit <b>Healthcare</b>
            <small>TECHNOLOGIES</small>
          </span>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#services">Services</a>
          <a href="#contact">Contact</a>
        </nav>

        <button
          className="nav-cta"
          onClick={() => goLogin("Patient")}
        >
          Patient Portal <span>↗</span>
        </button>
      </header>

      <main>

        {/* HERO SECTION */}

        <section className="hero-section" id="home">
          <div className="hero-copy">

            <div className="eyebrow">
              <i /> CARE THAT CONNECTS
            </div>

            <h1>
              Better care.
              <br />
              <em>Smarter health.</em>
            </h1>

            <p className="hero-lead">
              Healthcare services made more accessible through
              thoughtful technology and a patient-first approach.
            </p>

            <div className="hero-actions">
              <button
                className="button-primary"
                onClick={() => goLogin("Patient")}
              >
                Book an appointment <span>→</span>
              </button>

              <a className="text-link" href="#services">
                Explore services ↗
              </a>
            </div>

            <div className="hero-trust">
              <span>✓ Patient-focused care</span>
              <span>✓ Connected services</span>
              <span>✓ Simple online access</span>
            </div>
          </div>

          <div className="hero-art" aria-label="Healthcare illustration">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-cross">✚</div>

            <div className="art-card card-top">
              <b>Care, connected.</b>
              <small>Appointments • Records • Support</small>
            </div>

            <div className="art-card card-bottom">
              <span className="pulse">♥</span>
              <div>
                <b>Your health matters</b>
                <small>Every step of the way</small>
              </div>
            </div>

            <div className="art-circle">
              <span>✚</span>
            </div>
          </div>

          <div className="hero-bottom">
            <span>VIKSIT HEALTHCARE TECHNOLOGIES</span>
            <span>BATHINDA · PUNJAB · INDIA</span>
          </div>
        </section>

        {/* ABOUT SECTION */}

        <section className="intro-strip" id="about">
          <div className="intro-label">ABOUT VIKSIT</div>

          <h2>
            Technology with a <em>human touch.</em>
          </h2>

          <p>
            Viksit Healthcare Technologies is designed around a simple
            belief: accessing healthcare should feel clear, convenient
            and connected. Our digital platform brings essential
            hospital services together so patients and care teams can
            coordinate with greater ease.
          </p>

          <div className="values">
            <div>
              <b>01</b>
              <strong>Patient first</strong>
              <span>Designed around patient needs.</span>
            </div>

            <div>
              <b>02</b>
              <strong>Clarity</strong>
              <span>Simple access to essential services.</span>
            </div>

            <div>
              <b>03</b>
              <strong>Connected care</strong>
              <span>Better coordination across services.</span>
            </div>
          </div>
        </section>

        {/* SERVICES SECTION */}

        <section className="services-section" id="services">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <i /> OUR SERVICES
              </div>

              <h2>
                Healthcare, made <em>simpler.</em>
              </h2>
            </div>

            <p>
              Explore the services available through our hospital platform.
            </p>
          </div>

          <div className="service-grid">
            {services.map(([icon, title, desc]) => (
              <article className="service-tile" key={title}>
                <span className="service-icon">{icon}</span>

                <h3>{title}</h3>

                <p>{desc}</p>

                <button onClick={() => goLogin("Patient")}>
                  Access service ↗
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* LOGIN AND REGISTRATION PORTAL */}

        <section className="portal-section" id="portal">

          <div className="portal-aside">
            <div className="eyebrow">
              <i /> SECURE ACCESS
            </div>

            <h2>
              Your care team,
              <br />
              <em>one portal.</em>
            </h2>

            <p>
              Choose your portal to continue. Patients can create
              an account, while doctor and hospital-admin access
              is provided by the hospital.
            </p>

            <div className="portal-note">
              <span>✦</span>
              For emergencies, contact local emergency services directly.
            </div>
          </div>

          <div className="auth-card">

            {/* ROLE TABS */}

            <div className="auth-tabs">
              {["Patient", "Doctor", "Hospital Admin"].map((r) => (
                <button
                  key={r}
                  className={role === r ? "active" : ""}
                  onClick={() => {
                    setRole(r);
                    setMode("login");
                    setMessage("");
                    setRecoveryKey("");
                  }}
                >
                  {r === "Hospital Admin" ? "Admin" : r}
                </button>
              ))}
            </div>

            <h3>
              {mode === "register"
                ? "Create patient account"
                : mode === "recover"
                ? "Recover your password"
                : `${role} sign in`}
            </h3>

            <p className="auth-sub">
              {mode === "register"
                ? "Register to receive your unique Patient ID."
                : mode === "recover"
                ? "Recover your account using DOB and Secret Recovery Key."
                : "Enter the credentials provided for your account."}
            </p>

            <form
              onSubmit={
                mode === "recover"
                  ? submitRecovery
                  : submitAuth
              }
            >

              {/* PASSWORD RECOVERY FORM */}

              {mode === "recover" ? (
                <>
                  <label>
                    Mobile number
                    <input
                      type="tel"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Registered 10-digit mobile number"
                      pattern="[0-9]{10}"
                      required
                    />
                  </label>

                  <label>
                    Date of birth
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    Secret Recovery Key
                    <input
                      type="password"
                      value={recoveryKey}
                      onChange={(e) => setRecoveryKey(e.target.value)}
                      placeholder="Enter your recovery key"
                      required
                      autoComplete="off"
                    />
                  </label>

                  <label>
                    New password
                    <input
                      type="password"
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Create new password"
                      required
                    />
                  </label>
                </>
              ) : mode === "register" ? (

                /* PATIENT REGISTRATION FORM */

                <>
                  <label>
                    Full name
                    <input
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="Your full name"
                      required
                    />
                  </label>

                  <label>
                    Email address
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                  </label>

                  <label>
                    Mobile number
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      pattern="[0-9]{10}"
                      required
                    />
                  </label>

                  <label>
                    Date of birth
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      required
                    />
                  </label>

                  {/* NEW SECRET RECOVERY KEY FIELD */}

                  <label>
                    Secret Recovery Key
                    <input
                      type="password"
                      value={recoveryKey}
                      onChange={(e) => setRecoveryKey(e.target.value)}
                      placeholder="Create your secret recovery key"
                      required
                      autoComplete="off"
                    />
                  </label>
                </>
              ) : (

                /* LOGIN FORM */

                <>
                  <label>
                    {role === "Patient"
                      ? "Patient ID / Registered Mobile Number"
                      : role === "Doctor"
                      ? "Doctor ID / Username"
                      : "Admin username"}

                    <input
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={
                        role === "Patient"
                          ? "Enter registered mobile number"
                          : "Enter your login ID"
                      }
                      required
                      autoComplete="username"
                    />
                  </label>
                </>
              )}

              {/* PASSWORD FIELD */}

              {mode !== "recover" && (
                <label>
                  Password

                  <div className="password-field">
                    <input
                      type={
                        showPassword ? "text" : "password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      required
                      minLength={8}
                      autoComplete={
                        mode === "register"
                          ? "new-password"
                          : "current-password"
                      }
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </label>
              )}

              {/* SUBMIT BUTTON */}

              <button
                className="button-primary auth-submit"
                disabled={busy}
                type="submit"
              >
                {busy
                  ? "Please wait…"
                  : mode === "register"
                  ? "Create account"
                  : mode === "recover"
                  ? "Reset password"
                  : "Sign in securely"}

                <span>→</span>
              </button>
            </form>

            {/* MESSAGE */}

            {message && (
              <div className="auth-message" role="status">
                {message}
              </div>
            )}

            {recoveryResult && (
              <div
                className="auth-message"
                style={{
                  whiteSpace: "pre-line",
                  background: "#fff8e8",
                  color: "#6b4a12"
                }}
              >
                {recoveryResult}

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(recoveryResult);
                  }}
                  style={{
                    display: "block",
                    marginTop: 8
                  }}
                >
                  Copy recovery details
                </button>

                <button
                  type="button"
                  onClick={() => setRecoveryResult("")}
                  style={{
                    display: "block",
                    marginTop: 6
                  }}
                >
                  I have saved it
                </button>
              </div>
            )}

            {/* REGISTER / LOGIN SWITCH */}

            {role === "Patient" && mode !== "recover" && (
              <button
                className="mode-switch"
                onClick={() => {
                  setMode(
                    mode === "register" ? "login" : "register"
                  );

                  setMessage("");
                }}
              >
                {mode === "register"
                  ? "Already registered? Sign in"
                  : "New patient? Create an account"}
              </button>
            )}

            {/* FORGOT PASSWORD */}

            {mode !== "recover" && role === "Patient" && (
              <button
                className="mode-switch"
                onClick={() => {
                  setMode("recover");
                  setMessage("");
                }}
              >
                Forgot password? Recover with DOB + Secret Key
              </button>
            )}

            {mode === "recover" && (
              <button
                className="mode-switch"
                onClick={() => {
                  setMode("login");
                  setMessage("");
                }}
              >
                Back to sign in
              </button>
            )}

            {role !== "Patient" && (
              <p className="admin-hint">
                Accounts for doctors and hospital administrators
                must be created by the hospital administrator.
              </p>
            )}
          </div>
        </section>

        {/* CONTACT SECTION */}

        <section className="contact-section" id="contact">
          <div>
            <div className="eyebrow">
              <i /> GET IN TOUCH
            </div>

            <h2>
              Here when you
              <br />
              <em>need us.</em>
            </h2>
          </div>

          <div className="contact-details">
            <p>
              <span>LOCATION</span>
              Bathinda, Punjab, India
            </p>

            <p>
              <span>PHONE</span>
              <a href="tel:8676943031">8676943031</a>
            </p>

            <p>
              <span>EMAIL</span>
              <a href="mailto:vinitrajput4143@gmail.com">
                vinitrajput4143@gmail.com
              </a>
            </p>
          </div>
        </section>

      </main>

      {/* FOOTER */}

      <footer className="site-footer">
        <a className="brand footer-brand" href="#home">
          <span className="brand-mark">✚</span>

          <span>
            Viksit <b>Healthcare</b>
            <small>TECHNOLOGIES</small>
          </span>
        </a>

        <span>Care, clarity and connection.</span>

        <span>
          © {new Date().getFullYear()} Viksit Healthcare Technologies
        </span>
      </footer>

    </div>
  );
}

export default App;