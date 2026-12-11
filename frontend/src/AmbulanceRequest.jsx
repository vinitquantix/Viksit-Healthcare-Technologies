import { useState } from "react";

export default function AmbulanceRequest({ patient }) {
  const [form, setForm] = useState({
    patientName: patient?.name || "",
    phone: patient?.phone || "",
    pickupAddress: "",
    reason: ""
  });

  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [isError, setIsError] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  async function submit(e) {
    e.preventDefault();

    setBusy(true);
    setMessage("");
    setIsError(false);

    try {
      const session = JSON.parse(
        sessionStorage.getItem("vht_session") || "{}"
      );

      const patientId =
        patient?.id ||
        patient?._id ||
        patient?.patientId ||
        "";

      const res = await fetch(
        "http://localhost:5000/api/ambulances",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.token || ""}`
          },
          body: JSON.stringify({
            ...form,
            patientId
          })
        }
      );

      const data = await res.json();

      if (!res.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to submit ambulance request."
        );
      }

      // Safely read the booking reference from the response
      const booking =
        data.booking ||
        data.request ||
        data.ambulance ||
        data.data ||
        data;

      const reference =
        booking?.id ||
        booking?._id ||
        booking?.bookingId ||
        booking?.reference ||
        "";

      setMessage(
        reference
          ? `Ambulance request submitted successfully. Reference: ${reference}`
          : data.message || "Ambulance request submitted successfully. The hospital team will review it."
      );

      setIsError(false);

      setForm((prev) => ({
        ...prev,
        pickupAddress: "",
        reason: ""
      }));

    } catch (err) {
      setMessage(err.message || "Unable to submit request.");
      setIsError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      style={{
        padding: "35px 20px",
        background: "#f1f7f3"
      }}
    >
      <form
        onSubmit={submit}
        style={{
          maxWidth: 650,
          margin: "auto",
          background: "#fff",
          padding: 24,
          borderRadius: 12,
          border: "1px solid #e2ece6"
        }}
      >
        <div
          style={{
            fontSize: 10,
            letterSpacing: 2,
            color: "#16866e",
            fontWeight: 800
          }}
        >
          PATIENT SUPPORT
        </div>

        <h2 style={{ margin: "8px 0 4px" }}>
          Request an ambulance
        </h2>

        <p
          style={{
            fontSize: 12,
            color: "#718780",
            marginBottom: 18
          }}
        >
          The hospital team will receive your request and coordinate
          dispatch. This form does not provide live GPS tracking.
          For immediate emergencies, contact local emergency services.
        </p>

        {[
          ["patientName", "Patient name"],
          ["phone", "10-digit mobile number"],
          ["pickupAddress", "Pickup address"],
          ["reason", "Reason for request"]
        ].map(([key, label]) => (
          <label
            key={key}
            style={{
              display: "block",
              fontSize: 12,
              margin: "12px 0"
            }}
          >
            {label}

            <input
              name={key}
              type={key === "phone" ? "tel" : "text"}
              value={form[key]}
              onChange={handleChange}
              placeholder={`Enter ${label.toLowerCase()}`}
              required
              {...(key === "phone"
                ? {
                    pattern: "[0-9]{10}",
                    maxLength: 10,
                    minLength: 10,
                    inputMode: "numeric"
                  }
                : {})}
              style={{
                display: "block",
                width: "100%",
                padding: 11,
                border: "1px solid #dbe8e0",
                borderRadius: 6,
                marginTop: 5
              }}
            />
          </label>
        ))}

        <button
          type="submit"
          className="button-primary"
          disabled={busy}
        >
          {busy ? "Submitting..." : "Submit ambulance request"}
        </button>

        {message && (
          <p
            role="status"
            style={{
              marginTop: 12,
              fontSize: 12,
              color: isError ? "#b42318" : "#176c55"
            }}
          >
            {message}
          </p>
        )}
      </form>
    </section>
  );
}