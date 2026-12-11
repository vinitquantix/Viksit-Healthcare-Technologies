// =====================================================
// VIKSIT HEALTHCARE TECHNOLOGIES
// SMARTCARE - COMPLETE BACKEND SERVER
// File: backend/server.js
// =====================================================

const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();

// -----------------------------------------------------
// 1. ENVIRONMENT CONFIGURATION
// -----------------------------------------------------

const envPath = path.join(__dirname, ".env");

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");

  envContent.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) return;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) return;

    const key = trimmed.substring(0, separatorIndex).trim();
    const value = trimmed.substring(separatorIndex + 1).trim();

    if (key && process.env[key] === undefined) {
      process.env[key] = value.replace(/^["']|["']$/g, "");
    }
  });
}

const PORT = Number(process.env.PORT || 5000);

// -----------------------------------------------------
// 2. MIDDLEWARE
// -----------------------------------------------------

app.use(express.json({ limit: "5mb" }));

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );
  res.header(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") return res.sendStatus(200);

  next();
});

// -----------------------------------------------------
// 3. DATA STORAGE
// -----------------------------------------------------

const dataDirectory = path.join(__dirname, "data");

if (!fs.existsSync(dataDirectory)) {
  fs.mkdirSync(dataDirectory, { recursive: true });
}

const files = {
  beds: path.join(dataDirectory, "beds.json"),
  blood: path.join(dataDirectory, "blood-bank.json"),
  doctors: path.join(dataDirectory, "doctors.json"),
  appointments: path.join(dataDirectory, "appointments.json"),
  users: path.join(dataDirectory, "users.json"),
  pharmacy: path.join(dataDirectory, "pharmacy.json"),
  pharmacySales: path.join(dataDirectory, "pharmacy-sales.json"),
  finance: path.join(dataDirectory, "finance.json"),
  ambulances: path.join(dataDirectory, "ambulances.json"),
};

function readJson(filePath, defaultValue) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2));
      return defaultValue;
    }

    const content = fs.readFileSync(filePath, "utf8");
    if (!content.trim()) return defaultValue;

    return JSON.parse(content);
  } catch (error) {
    console.error(`Error reading ${path.basename(filePath)}:`, error.message);
    return defaultValue;
  }
}

function saveJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function makeId(prefix = "ID") {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function todayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function isValidTime(value) {
  return typeof value === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

// -----------------------------------------------------
// 4. INITIAL DATA
// -----------------------------------------------------

function createInitialBeds() {
  const result = [];

  for (let i = 1; i <= 40; i++) {
    result.push({
      id: `BED-G-${i}`,
      bedNumber: `G-${i}`,
      type: "General",
      status: "Available",
      patientName: "",
      patientId: "",
      admittedAt: null,
    });
  }

  for (let i = 1; i <= 10; i++) {
    result.push({
      id: `BED-I-${i}`,
      bedNumber: `ICU-${i}`,
      type: "ICU",
      status: "Available",
      patientName: "",
      patientId: "",
      admittedAt: null,
    });
  }

  return result;
}

const BLOOD_GROUPS = [
  "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
];

const defaultDoctors = [
  {
    id: "DOC-001",
    name: "Dr. Raj Sharma",
    specialization: "Cardiology",
    qualification: "MBBS, MD",
    experience: 8,
    consultationFee: 500,
    availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    startTime: "09:00",
    endTime: "17:00",
    hospital: "Viksit Healthcare Technologies",
    address: "Bathinda, Punjab, India",
    available: true,
  },
];

const defaultAppointments = [];

let beds = readJson(files.beds, []);

if (!Array.isArray(beds) || beds.length === 0) {
  beds = createInitialBeds();
  saveJson(files.beds, beds);
}

let doctors = readJson(files.doctors, defaultDoctors);
let appointments = readJson(files.appointments, defaultAppointments);
let users = readJson(files.users, []);

const pharmacyData = readJson(files.pharmacy, {
  items: [],
  sales: [],
});

let pharmacy = Array.isArray(pharmacyData)
  ? pharmacyData
  : Array.isArray(pharmacyData.items)
    ? pharmacyData.items
    : [];

let pharmacySales = readJson(files.pharmacySales, []);

const financeData = readJson(files.finance, {
  expenses: [],
  payments: [],
});

let financeRecords = Array.isArray(financeData)
  ? financeData
  : Array.isArray(financeData.payments)
    ? financeData.payments
    : [];

let financeExpenses = Array.isArray(financeData.expenses)
  ? financeData.expenses
  : [];

let ambulances = readJson(files.ambulances, []);

const defaultBloodData = BLOOD_GROUPS.map((group) => ({
  group,
  units: 0,
}));

const savedBloodData = readJson(files.blood, defaultBloodData);

let bloodData = Array.isArray(savedBloodData)
  ? savedBloodData
  : defaultBloodData;

BLOOD_GROUPS.forEach((group) => {
  if (!bloodData.some((item) => item.group === group)) {
    bloodData.push({ group, units: 0 });
  }
});

if (!Array.isArray(savedBloodData)) {
  saveJson(files.blood, bloodData);
}

// -----------------------------------------------------
// 5. AUTHENTICATION HELPERS
// -----------------------------------------------------

const authSessions = new Map();

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return { salt, hash };
}

function verifyPassword(password, salt, originalHash) {
  if (!salt || !originalHash) return false;

  const hash = crypto.scryptSync(String(password), salt, 64);
  const original = Buffer.from(originalHash, "hex");

  return original.length === hash.length &&
    crypto.timingSafeEqual(hash, original);
}

function createSession(user) {
  const token = crypto.randomBytes(32).toString("hex");

  authSessions.set(token, {
    id: user.id,
    role: user.role,
    name: user.name,
    createdAt: Date.now(),
  });

  return token;
}

function authenticateUser(req, res, next) {
  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!token || !authSessions.has(token)) {
    return res.status(401).json({
      success: false,
      message: "Please login first.",
    });
  }

  req.user = authSessions.get(token);
  req.token = token;
  next();
}

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to perform this action.",
      });
    }

    next();
  };
}

const adminOnly = [authenticateUser, allowRoles("admin")];
const doctorOrAdmin = [
  authenticateUser,
  allowRoles("doctor", "admin"),
];

// -----------------------------------------------------
// 6. BASIC ROUTES
// -----------------------------------------------------

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to Viksit Healthcare Technologies API",
    project: "SmartCare",
    status: "Running",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Backend is working properly.",
    time: new Date().toISOString(),
  });
});

// -----------------------------------------------------
// 7. AUTHENTICATION ROUTES
// -----------------------------------------------------

// Patient registration
app.post("/api/auth/register", (req, res) => {
  try {
    const { name, phone, email, password, dob, recoveryKey } = req.body;

    if (
      !isNonEmptyString(name) ||
      !isNonEmptyString(phone) ||
      !isNonEmptyString(password) ||
      !isNonEmptyString(dob) ||
      !isNonEmptyString(recoveryKey)
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, phone, password, DOB and recovery key are required.",
      });
    }

    if (!/^\d{10}$/.test(phone.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 10-digit mobile number.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 6 characters.",
      });
    }

    if (users.some((user) => user.phone === phone.trim())) {
      return res.status(409).json({
        success: false,
        message: "This phone number is already registered.",
      });
    }

    const passwordData = hashPassword(password);
    const recoveryData = hashPassword(recoveryKey.trim().toLowerCase());

    const newUser = {
      id: makeId("PAT"),
      name: name.trim(),
      phone: phone.trim(),
      email: email ? String(email).trim() : "",
      dob: dob.trim(),
      role: "patient",
      passwordSalt: passwordData.salt,
      passwordHash: passwordData.hash,
      recoverySalt: recoveryData.salt,
      recoveryHash: recoveryData.hash,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    saveJson(files.users, users);

    const token = createSession(newUser);

    res.status(201).json({
      success: true,
      message: "Patient registered successfully.",
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        phone: newUser.phone,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({
      success: false,
      message: "Registration failed.",
    });
  }
});

// Patient login
app.post("/api/auth/login", (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!isNonEmptyString(phone) || !isNonEmptyString(password)) {
      return res.status(400).json({
        success: false,
        message: "Phone and password are required.",
      });
    }

    const user = users.find((item) => item.phone === phone.trim());

    if (
      !user ||
      !verifyPassword(password, user.passwordSalt, user.passwordHash)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid phone number or password.",
      });
    }

    const token = createSession(user);

    res.json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Patient login error:", error);
    res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
});

// Admin login
app.post("/api/auth/admin/login", (req, res) => {
  const { loginId, password } = req.body;

  const adminId = process.env.ADMIN_LOGIN_ID;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminId || !adminPassword) {
    return res.status(500).json({
      success: false,
      message: "Admin credentials are not configured in .env file.",
    });
  }

  if (loginId !== adminId || password !== adminPassword) {
    return res.status(401).json({
      success: false,
      message: "Invalid admin login details.",
    });
  }

  const adminUser = {
    id: "ADMIN-001",
    name: "Hospital Admin",
    role: "admin",
  };

  const token = createSession(adminUser);

  res.json({
    success: true,
    message: "Admin login successful.",
    token,
    user: adminUser,
  });
});

// Doctor login
app.post("/api/auth/doctor/login", (req, res) => {
  const { loginId, password } = req.body;

  const doctorUser = users.find(
    (user) => user.role === "doctor" && user.loginId === loginId
  );

  if (
    !doctorUser ||
    !verifyPassword(
      password,
      doctorUser.passwordSalt,
      doctorUser.passwordHash
    )
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid doctor login details.",
    });
  }

  const token = createSession(doctorUser);

  res.json({
    success: true,
    message: "Doctor login successful.",
    token,
    user: {
      id: doctorUser.id,
      name: doctorUser.name,
      role: doctorUser.role,
      doctorId: doctorUser.doctorId,
    },
  });
});

// Admin creates doctor login
app.post("/api/auth/doctor/create", ...adminOnly, (req, res) => {
  const { doctorId, loginId, password } = req.body;

  if (
    !isNonEmptyString(doctorId) ||
    !isNonEmptyString(loginId) ||
    !isNonEmptyString(password)
  ) {
    return res.status(400).json({
      success: false,
      message: "Doctor ID, login ID and password are required.",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Password must contain at least 6 characters.",
    });
  }

  const doctor = doctors.find((item) => item.id === doctorId);

  if (!doctor) {
    return res.status(404).json({
      success: false,
      message: "Doctor profile not found.",
    });
  }

  if (users.some((item) => item.loginId === loginId.trim())) {
    return res.status(409).json({
      success: false,
      message: "This login ID is already in use.",
    });
  }

  const passwordData = hashPassword(password);

  users.push({
    id: makeId("DOCUSER"),
    doctorId,
    name: doctor.name,
    loginId: loginId.trim(),
    role: "doctor",
    passwordSalt: passwordData.salt,
    passwordHash: passwordData.hash,
    createdAt: new Date().toISOString(),
  });

  saveJson(files.users, users);

  res.status(201).json({
    success: true,
    message: "Doctor login created successfully.",
  });
});

// Patient password recovery
app.post("/api/auth/patient/recover", (req, res) => {
  const { phone, dob, recoveryKey, newPassword } = req.body;

  if (
    !isNonEmptyString(phone) ||
    !isNonEmptyString(dob) ||
    !isNonEmptyString(recoveryKey) ||
    !isNonEmptyString(newPassword)
  ) {
    return res.status(400).json({
      success: false,
      message: "All recovery fields are required.",
    });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({
      success: false,
      message: "New password must contain at least 6 characters.",
    });
  }

  const user = users.find(
    (item) => item.phone === phone.trim() && item.role === "patient"
  );

  if (
    !user ||
    user.dob !== dob.trim() ||
    !user.recoverySalt ||
    !user.recoveryHash ||
    !verifyPassword(
      recoveryKey.trim().toLowerCase(),
      user.recoverySalt,
      user.recoveryHash
    )
  ) {
    return res.status(401).json({
      success: false,
      message: "Recovery details are incorrect.",
    });
  }

  const passwordData = hashPassword(newPassword);
  user.passwordSalt = passwordData.salt;
  user.passwordHash = passwordData.hash;

  saveJson(files.users, users);

  res.json({
    success: true,
    message: "Password reset successfully.",
  });
});

// Current logged-in user
app.get("/api/auth/me", authenticateUser, (req, res) => {
  const user = users.find((item) => item.id === req.user.id);

  res.json({
    success: true,
    user: user
      ? {
          id: user.id,
          name: user.name,
          phone: user.phone,
          email: user.email,
          role: user.role,
          doctorId: user.doctorId,
        }
      : req.user,
  });
});

// Logout
app.post("/api/auth/logout", authenticateUser, (req, res) => {
  authSessions.delete(req.token);

  res.json({
    success: true,
    message: "Logged out successfully.",
  });
});

// -----------------------------------------------------
// 8. DOCTOR MANAGEMENT
// -----------------------------------------------------

app.get("/api/doctors", (req, res) => {
  res.json({
    success: true,
    doctors,
  });
});

// Patient: doctors available on selected date
app.get("/api/doctors/availability", (req, res) => {
  const { date } = req.query;

  if (!isValidDate(date)) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid date (YYYY-MM-DD).",
    });
  }

  if (date < todayString()) {
    return res.status(400).json({
      success: false,
      message: "Past date appointments are not allowed.",
    });
  }

  const selectedDay = new Date(`${date}T12:00:00`).toLocaleDateString(
    "en-US",
    { weekday: "long" }
  );

  const availableDoctors = doctors
    .filter((doctor) => {
      return (
        doctor.available !== false &&
        Array.isArray(doctor.availableDays) &&
        doctor.availableDays.includes(selectedDay)
      );
    })
    .map((doctor) => {
      const slots = [];
      const start = doctor.startTime || "09:00";
      const end = doctor.endTime || "17:00";

      if (!isValidTime(start) || !isValidTime(end)) {
        return {
          ...doctor,
          hospitalName: doctor.hospital,
          hospitalAddress: doctor.address,
          slots: [],
          availableSlots: 0,
        };
      }

      const [startHour, startMinute] = start.split(":").map(Number);
      const [endHour, endMinute] = end.split(":").map(Number);

      let current = startHour * 60 + startMinute;
      const finish = endHour * 60 + endMinute;

      while (current + 30 <= finish) {
        const hour = Math.floor(current / 60);
        const minute = current % 60;

        const time = `${String(hour).padStart(2, "0")}:${String(
          minute
        ).padStart(2, "0")}`;

        const booked = appointments.some(
          (appointment) =>
            appointment.doctorId === doctor.id &&
            (appointment.date || appointment.appointmentDate) === date &&
            (appointment.time || appointment.appointmentTime) === time &&
            !["Cancelled", "Rejected"].includes(appointment.status)
        );

        const displayHour = hour % 12 || 12;
        const period = hour >= 12 ? "PM" : "AM";

        slots.push({
          time,
          displayTime: `${displayHour}:${String(minute).padStart(2, "0")} ${period}`,
          available: !booked,
        });

        current += 30;
      }

      return {
        ...doctor,
        hospitalName: doctor.hospital,
        hospitalAddress: doctor.address,
        slots,
        availableSlots: slots.filter((slot) => slot.available).length,
      };
    });

  res.json({
    success: true,
    doctors: availableDoctors,
  });
});

app.get("/api/doctors/:id", (req, res) => {
  const doctor = doctors.find((item) => item.id === req.params.id);

  if (!doctor) {
    return res.status(404).json({
      success: false,
      message: "Doctor not found.",
    });
  }

  res.json({
    success: true,
    doctor,
  });
});

app.post("/api/doctors", ...adminOnly, (req, res) => {
  const {
    name,
    specialization,
    qualification,
    experience,
    consultationFee,
    availableDays,
    startTime,
    endTime,
    hospital,
    address,
  } = req.body;

  if (!isNonEmptyString(name) || !isNonEmptyString(specialization)) {
    return res.status(400).json({
      success: false,
      message: "Doctor name and specialization are required.",
    });
  }

  if (
    (startTime && !isValidTime(startTime)) ||
    (endTime && !isValidTime(endTime))
  ) {
    return res.status(400).json({
      success: false,
      message: "Doctor schedule time is invalid.",
    });
  }

  const doctor = {
    id: makeId("DOC"),
    name: name.trim(),
    specialization: specialization.trim(),
    qualification: qualification || "",
    experience: Number(experience) || 0,
    consultationFee: Number(consultationFee) || 0,
    availableDays: Array.isArray(availableDays) ? availableDays : [],
    startTime: startTime || "09:00",
    endTime: endTime || "17:00",
    hospital: hospital || "Viksit Healthcare Technologies",
    address: address || "Bathinda, Punjab, India",
    available: true,
  };

  doctors.push(doctor);
  saveJson(files.doctors, doctors);

  res.status(201).json({
    success: true,
    message: "Doctor added successfully.",
    doctor,
  });
});

// Doctor availability toggle
app.patch("/api/doctors/:id/availability", ...adminOnly, (req, res) => {
  const doctor = doctors.find((item) => item.id === req.params.id);

  if (!doctor) {
    return res.status(404).json({
      success: false,
      message: "Doctor not found.",
    });
  }

  if (typeof req.body.available !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "Valid availability status is required.",
    });
  }

  doctor.available = req.body.available;
  saveJson(files.doctors, doctors);

  res.json({
    success: true,
    message: `Doctor marked ${doctor.available ? "Available" : "Unavailable"}.`,
    doctor,
  });
});

app.put("/api/doctors/:id", ...adminOnly, (req, res) => {
  const index = doctors.findIndex((item) => item.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: "Doctor not found.",
    });
  }

  doctors[index] = {
    ...doctors[index],
    ...req.body,
    id: doctors[index].id,
  };

  saveJson(files.doctors, doctors);

  res.json({
    success: true,
    message: "Doctor updated successfully.",
    doctor: doctors[index],
  });
});

app.delete("/api/doctors/:id", ...adminOnly, (req, res) => {
  const doctor = doctors.find((item) => item.id === req.params.id);

  if (!doctor) {
    return res.status(404).json({
      success: false,
      message: "Doctor not found.",
    });
  }

  doctors = doctors.filter((item) => item.id !== req.params.id);
  saveJson(files.doctors, doctors);

  res.json({
    success: true,
    message: "Doctor deleted successfully.",
  });
});

// -----------------------------------------------------
// 9. BED MANAGEMENT
// -----------------------------------------------------

app.get("/api/beds", (req, res) => {
  const generalBeds = beds.filter((bed) => bed.type === "General");
  const icuBeds = beds.filter((bed) => bed.type === "ICU");

  const available = (list) =>
    list.filter((bed) => bed.status === "Available").length;

  const occupied = (list) =>
    list.filter((bed) => bed.status === "Occupied").length;

  res.json({
    success: true,
    beds,
    summary: {
      totalBeds: beds.length,
      occupiedBeds: occupied(beds),
      availableBeds: available(beds),
      general: {
        total: generalBeds.length,
        occupied: occupied(generalBeds),
        available: available(generalBeds),
      },
      icu: {
        total: icuBeds.length,
        occupied: occupied(icuBeds),
        available: available(icuBeds),
      },
    },
  });
});

// Add bed
app.post("/api/beds", ...adminOnly, (req, res) => {
  const { bedNumber, type } = req.body;

  if (
    !isNonEmptyString(bedNumber) ||
    !["General", "ICU"].includes(type)
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid bed number and bed type are required.",
    });
  }

  if (
    beds.some(
      (bed) =>
        bed.bedNumber.toLowerCase() === bedNumber.trim().toLowerCase()
    )
  ) {
    return res.status(409).json({
      success: false,
      message: "This bed number already exists.",
    });
  }

  const newBed = {
    id: makeId("BED"),
    bedNumber: bedNumber.trim(),
    type,
    status: "Available",
    patientName: "",
    patientId: "",
    admittedAt: null,
  };

  beds.push(newBed);
  saveJson(files.beds, beds);

  res.status(201).json({
    success: true,
    message: "New bed added successfully.",
    bed: newBed,
  });
});

// Assign bed
app.post("/api/beds/assign", ...adminOnly, (req, res) => {
  const { bedId, patientName, patientId } = req.body;

  if (!isNonEmptyString(bedId) || !isNonEmptyString(patientName)) {
    return res.status(400).json({
      success: false,
      message: "Bed ID and patient name are required.",
    });
  }

  const bed = beds.find((item) => item.id === bedId);

  if (!bed) {
    return res.status(404).json({
      success: false,
      message: "Bed not found.",
    });
  }

  if (bed.status !== "Available") {
    return res.status(400).json({
      success: false,
      message: "This bed is not available.",
    });
  }

  bed.status = "Occupied";
  bed.patientName = patientName.trim();
  bed.patientId = patientId || "";
  bed.admittedAt = new Date().toISOString();

  saveJson(files.beds, beds);

  res.json({
    success: true,
    message: "Bed assigned successfully.",
    bed,
  });
});

// Discharge patient
app.patch("/api/beds/:id/discharge", ...adminOnly, (req, res) => {
  const bed = beds.find((item) => item.id === req.params.id);

  if (!bed) {
    return res.status(404).json({
      success: false,
      message: "Bed not found.",
    });
  }

  bed.status = "Available";
  bed.patientName = "";
  bed.patientId = "";
  bed.admittedAt = null;

  saveJson(files.beds, beds);

  res.json({
    success: true,
    message: "Patient discharged and bed released.",
    bed,
  });
});

// Update bed
app.patch("/api/beds/:id", ...adminOnly, (req, res) => {
  const bed = beds.find((item) => item.id === req.params.id);

  if (!bed) {
    return res.status(404).json({
      success: false,
      message: "Bed not found.",
    });
  }

  const { status, patientName, patientId } = req.body;

  if (
    status &&
    !["Available", "Occupied", "Maintenance"].includes(status)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid bed status.",
    });
  }

  if (status === "Occupied" && !isNonEmptyString(patientName)) {
    return res.status(400).json({
      success: false,
      message: "Patient name is required.",
    });
  }

  if (status) bed.status = status;

  if (status === "Occupied") {
    bed.patientName = patientName.trim();
    bed.patientId = patientId || "";
    bed.admittedAt = new Date().toISOString();
  }

  if (status === "Available") {
    bed.patientName = "";
    bed.patientId = "";
    bed.admittedAt = null;
  }

  saveJson(files.beds, beds);

  res.json({
    success: true,
    message: "Bed updated successfully.",
    bed,
  });
});

// -----------------------------------------------------
// 10. APPOINTMENT MANAGEMENT
// -----------------------------------------------------

// Get appointments for logged-in user
app.get("/api/appointments", authenticateUser, (req, res) => {
  let result = appointments;

  if (req.user.role === "patient") {
    result = appointments.filter(
      (item) => item.patientId === req.user.id
    );
  }

  if (req.user.role === "doctor") {
    const doctorUser = users.find((item) => item.id === req.user.id);

    result = appointments.filter(
      (item) => item.doctorId === doctorUser?.doctorId
    );
  }

  res.json({
    success: true,
    appointments: result,
  });
});

// Patient appointment history by phone number
app.get(
  "/api/appointments/patient/:phone",
  authenticateUser,
  allowRoles("patient"),
  (req, res) => {
    const loggedInPatient = users.find(
      (item) => item.id === req.user.id
    );

    if (
      !loggedInPatient ||
      loggedInPatient.phone !== req.params.phone
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only view your own appointment history.",
      });
    }

    const result = appointments.filter(
      (item) => item.patientId === req.user.id
    );

    res.json({
      success: true,
      appointments: result,
    });
  }
);

// Get one appointment
app.get("/api/appointments/:id", authenticateUser, (req, res) => {
  const appointment = appointments.find(
    (item) => item.id === req.params.id
  );

  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: "Appointment not found.",
    });
  }

  if (
    req.user.role === "patient" &&
    appointment.patientId !== req.user.id
  ) {
    return res.status(403).json({
      success: false,
      message: "You cannot view this appointment.",
    });
  }

  if (req.user.role === "doctor") {
    const doctorUser = users.find((item) => item.id === req.user.id);

    if (appointment.doctorId !== doctorUser?.doctorId) {
      return res.status(403).json({
        success: false,
        message: "You cannot view this appointment.",
      });
    }
  }

  res.json({
    success: true,
    appointment,
  });
});

// Patient books appointment
app.post(
  "/api/appointments",
  authenticateUser,
  allowRoles("patient"),
  (req, res) => {
    try {
      // Supports both PatientDashboard and alternate API field names.
      const doctorId = req.body.doctorId;
      const date = req.body.appointmentDate || req.body.date;
      const time = req.body.appointmentTime || req.body.time;
      const department =
        req.body.department || req.body.specialization || "";
      const reason =
        req.body.problem || req.body.reason || "";

      if (
        !isNonEmptyString(doctorId) ||
        !isValidDate(date) ||
        !isValidTime(time)
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid doctor, date and time are required.",
        });
      }

      if (date < todayString()) {
        return res.status(400).json({
          success: false,
          message: "Past date appointments are not allowed.",
        });
      }

      const doctor = doctors.find((item) => item.id === doctorId);

      if (!doctor || doctor.available === false) {
        return res.status(404).json({
          success: false,
          message: "Doctor is not available.",
        });
      }

      const selectedDay = new Date(`${date}T12:00:00`).toLocaleDateString(
        "en-US",
        { weekday: "long" }
      );

      if (
        !Array.isArray(doctor.availableDays) ||
        !doctor.availableDays.includes(selectedDay)
      ) {
        return res.status(400).json({
          success: false,
          message: "Doctor is not available on the selected date.",
        });
      }

      const [startHour, startMinute] = (doctor.startTime || "09:00")
        .split(":")
        .map(Number);

      const [endHour, endMinute] = (doctor.endTime || "17:00")
        .split(":")
        .map(Number);

      const selectedMinutes =
        Number(time.split(":")[0]) * 60 + Number(time.split(":")[1]);

      if (
        selectedMinutes < startHour * 60 + startMinute ||
        selectedMinutes + 30 > endHour * 60 + endMinute ||
        selectedMinutes % 30 !== 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Selected time is outside the doctor's schedule.",
        });
      }

      const slotTaken = appointments.some(
        (item) =>
          item.doctorId === doctorId &&
          (item.date || item.appointmentDate) === date &&
          (item.time || item.appointmentTime) === time &&
          !["Cancelled", "Rejected"].includes(item.status)
      );

      if (slotTaken) {
        return res.status(409).json({
          success: false,
          message: "This appointment slot is already booked.",
        });
      }

      const patient = users.find((item) => item.id === req.user.id);

      if (!patient) {
        return res.status(404).json({
          success: false,
          message: "Patient account not found.",
        });
      }

      const patientName =
        isNonEmptyString(req.body.patientName)
          ? req.body.patientName.trim()
          : patient.name;

      const patientPhone =
        isNonEmptyString(req.body.phone)
          ? req.body.phone.trim()
          : patient.phone;

      if (patientPhone !== patient.phone) {
        return res.status(400).json({
          success: false,
          message: "Appointment mobile number must match your registered number.",
        });
      }

      const appointment = {
        id: makeId("APT"),
        bookingId: makeId("VHT"),
        token: appointments.filter(
          (item) => (item.date || item.appointmentDate) === date
        ).length + 1,

        patientId: req.user.id,
        patientName,
        patientPhone,
        phone: patientPhone,
        age: Number(req.body.age) || "",
        gender: req.body.gender || "",
        bloodGroup: req.body.bloodGroup || "",

        doctorId: doctor.id,
        doctorName: doctor.name,
        specialization: doctor.specialization,

        department: department || doctor.specialization,
        problem: reason,
        reason,
        symptoms: req.body.symptoms || "",
        medicalHistory: req.body.medicalHistory || "",
        allergies: req.body.allergies || "",

        date,
        time,
        appointmentDate: date,
        appointmentTime: time,

        consultationFee: Number(doctor.consultationFee) || 0,
        hospitalName: doctor.hospital || "Viksit Healthcare Technologies",
        hospitalAddress: doctor.address || "Bathinda, Punjab, India",

        status: "Pending",
        prescription: "",
        paymentStatus: "Unpaid",
        paymentMethod: "",
        createdAt: new Date().toISOString(),
      };

      appointments.push(appointment);
      saveJson(files.appointments, appointments);

      res.status(201).json({
        success: true,
        message: "Appointment booked successfully.",
        appointment,
        receipt: appointment,
      });
    } catch (error) {
      console.error("Appointment booking error:", error);

      res.status(500).json({
        success: false,
        message: "Appointment booking failed.",
      });
    }
  }
);

// Update appointment status
app.patch(
  "/api/appointments/:id/status",
  authenticateUser,
  (req, res) => {
    const appointment = appointments.find(
      (item) => item.id === req.params.id
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    const newStatus = req.body.status;

    const allowedStatuses = [
      "Pending",
      "Confirmed",
      "Completed",
      "Cancelled",
      "Rejected",
    ];

    if (!allowedStatuses.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment status.",
      });
    }

    // Patient is only allowed to cancel their own appointment.
    if (req.user.role === "patient") {
      if (appointment.patientId !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: "You cannot update this appointment.",
        });
      }

      if (newStatus !== "Cancelled") {
        return res.status(403).json({
          success: false,
          message: "Patients can only cancel appointments.",
        });
      }

      if (["Completed", "Cancelled", "Rejected"].includes(appointment.status)) {
        return res.status(400).json({
          success: false,
          message: "This appointment can no longer be cancelled.",
        });
      }
    }

    if (req.user.role === "doctor") {
      const doctorUser = users.find((item) => item.id === req.user.id);

      if (appointment.doctorId !== doctorUser?.doctorId) {
        return res.status(403).json({
          success: false,
          message: "You cannot update this appointment.",
        });
      }
    }

    appointment.status = newStatus;
    appointment.updatedAt = new Date().toISOString();

    saveJson(files.appointments, appointments);

    res.json({
      success: true,
      message: "Appointment status updated.",
      appointment,
    });
  }
);

// Doctor adds prescription
app.put(
  "/api/appointments/:id/prescription",
  ...doctorOrAdmin,
  (req, res) => {
    const appointment = appointments.find(
      (item) => item.id === req.params.id
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    if (req.user.role === "doctor") {
      const doctorUser = users.find((item) => item.id === req.user.id);

      if (appointment.doctorId !== doctorUser?.doctorId) {
        return res.status(403).json({
          success: false,
          message: "You cannot prescribe for this appointment.",
        });
      }
    }

    if (!isNonEmptyString(req.body.prescription)) {
      return res.status(400).json({
        success: false,
        message: "Prescription is required.",
      });
    }

    appointment.prescription = req.body.prescription;
    appointment.prescriptionUpdatedAt = new Date().toISOString();

    saveJson(files.appointments, appointments);

    res.json({
      success: true,
      message: "Prescription saved successfully.",
      appointment,
    });
  }
);

// Admin deletes appointment
app.delete("/api/appointments/:id", ...adminOnly, (req, res) => {
  const exists = appointments.some((item) => item.id === req.params.id);

  if (!exists) {
    return res.status(404).json({
      success: false,
      message: "Appointment not found.",
    });
  }

  appointments = appointments.filter((item) => item.id !== req.params.id);
  saveJson(files.appointments, appointments);

  res.json({
    success: true,
    message: "Appointment deleted successfully.",
  });
});

// -----------------------------------------------------
// 11. BLOOD BANK MANAGEMENT
// -----------------------------------------------------

app.get("/api/blood-bank", (req, res) => {
  res.json({
    success: true,
    bloodBank: bloodData,
  });
});

app.patch("/api/blood-bank/:group", ...adminOnly, (req, res) => {
  const group = req.params.group.toUpperCase();
  const units = Number(req.body.units);

  if (
    !BLOOD_GROUPS.includes(group) ||
    !Number.isFinite(units) ||
    units < 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid blood group and non-negative units are required.",
    });
  }

  const item = bloodData.find((blood) => blood.group === group);
  item.units = units;

  saveJson(files.blood, bloodData);

  res.json({
    success: true,
    message: "Blood stock updated.",
    item,
  });
});

app.post("/api/blood-bank/:group/add", ...adminOnly, (req, res) => {
  const group = req.params.group.toUpperCase();
  const units = Number(req.body.units);

  if (
    !BLOOD_GROUPS.includes(group) ||
    !Number.isInteger(units) ||
    units <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid blood group and positive whole number of units.",
    });
  }

  const item = bloodData.find((blood) => blood.group === group);
  item.units += units;

  saveJson(files.blood, bloodData);

  res.json({
    success: true,
    message: "Blood units added successfully.",
    item,
  });
});

app.post("/api/blood-bank/:group/remove", ...adminOnly, (req, res) => {
  const group = req.params.group.toUpperCase();
  const units = Number(req.body.units);

  if (
    !BLOOD_GROUPS.includes(group) ||
    !Number.isInteger(units) ||
    units <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid blood group and positive whole number of units.",
    });
  }

  const item = bloodData.find((blood) => blood.group === group);

  if (item.units < units) {
    return res.status(400).json({
      success: false,
      message: "Not enough blood units available.",
    });
  }

  item.units -= units;
  saveJson(files.blood, bloodData);

  res.json({
    success: true,
    message: "Blood units removed successfully.",
    item,
  });
});

// -----------------------------------------------------
// 12. AMBULANCE BOOKING MANAGEMENT
// -----------------------------------------------------

app.get("/api/ambulances", ...adminOnly, (req, res) => {
  res.json({
    success: true,
    ambulances,
  });
});

// Patient requests ambulance
app.post(
  "/api/ambulances",
  authenticateUser,
  allowRoles("patient"),
  (req, res) => {
    const {
      patientName,
      phone,
      pickupAddress,
      destination,
      emergencyType,
    } = req.body;

    if (
      !isNonEmptyString(patientName) ||
      !isNonEmptyString(phone) ||
      !isNonEmptyString(pickupAddress)
    ) {
      return res.status(400).json({
        success: false,
        message: "Patient name, phone and pickup address are required.",
      });
    }

    const patient = users.find((item) => item.id === req.user.id);

    if (!patient || patient.phone !== phone.trim()) {
      return res.status(400).json({
        success: false,
        message: "Use your registered mobile number.",
      });
    }

    const ambulance = {
      id: makeId("AMB"),
      patientId: req.user.id,
      patientName: patientName.trim(),
      phone: phone.trim(),
      pickupAddress: pickupAddress.trim(),
      destination: destination || "Viksit Healthcare Technologies Hospital",
      emergencyType: emergencyType || "General",
      status: "Requested",
      assignedVehicle: null,
      assignedDriver: null,
      createdAt: new Date().toISOString(),
    };

    ambulances.push(ambulance);
    saveJson(files.ambulances, ambulances);

    res.status(201).json({
      success: true,
      message: "Ambulance request submitted successfully.",
      ambulance,
    });
  }
);

// Patient views own ambulance requests
app.get(
  "/api/ambulances/my-requests",
  authenticateUser,
  allowRoles("patient"),
  (req, res) => {
    const result = ambulances.filter(
      (item) => item.patientId === req.user.id
    );

    res.json({
      success: true,
      ambulances: result,
    });
  }
);

// Admin assigns ambulance
app.patch("/api/ambulances/:id/assign", ...adminOnly, (req, res) => {
  const ambulance = ambulances.find((item) => item.id === req.params.id);

  if (!ambulance) {
    return res.status(404).json({
      success: false,
      message: "Ambulance request not found.",
    });
  }

  const { vehicleNumber, driverName, driverPhone } = req.body;

  if (!isNonEmptyString(vehicleNumber) || !isNonEmptyString(driverName)) {
    return res.status(400).json({
      success: false,
      message: "Vehicle number and driver name are required.",
    });
  }

  ambulance.assignedVehicle = vehicleNumber.trim();
  ambulance.assignedDriver = driverName.trim();
  ambulance.driverPhone = driverPhone || "";
  ambulance.status = "Assigned";

  saveJson(files.ambulances, ambulances);

  res.json({
    success: true,
    message: "Ambulance assigned successfully.",
    ambulance,
  });
});

// Admin updates ambulance status
app.patch("/api/ambulances/:id/status", ...adminOnly, (req, res) => {
  const ambulance = ambulances.find((item) => item.id === req.params.id);

  if (!ambulance) {
    return res.status(404).json({
      success: false,
      message: "Ambulance request not found.",
    });
  }

  const allowedStatuses = [
    "Requested",
    "Assigned",
    "On the Way",
    "Completed",
    "Cancelled",
  ];

  if (!allowedStatuses.includes(req.body.status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid ambulance status.",
    });
  }

  ambulance.status = req.body.status;
  saveJson(files.ambulances, ambulances);

  res.json({
    success: true,
    message: "Ambulance status updated.",
    ambulance,
  });
});

// -----------------------------------------------------
// 13. PHARMACY INVENTORY
// -----------------------------------------------------

app.get("/api/pharmacy", ...adminOnly, (req, res) => {
  res.json({
    success: true,
    medicines: pharmacy,
  });
});

app.post("/api/pharmacy", ...adminOnly, (req, res) => {
  const { name, category, quantity, price, expiryDate } = req.body;

  if (!isNonEmptyString(name)) {
    return res.status(400).json({
      success: false,
      message: "Medicine name is required.",
    });
  }

  const medicine = {
    id: makeId("MED"),
    name: name.trim(),
    category: category || "General",
    quantity: Math.max(0, Number(quantity) || 0),
    price: Math.max(0, Number(price) || 0),
    expiryDate: expiryDate || "",
    createdAt: new Date().toISOString(),
  };

  pharmacy.push(medicine);
  saveJson(files.pharmacy, pharmacy);

  res.status(201).json({
    success: true,
    message: "Medicine added successfully.",
    medicine,
  });
});

app.put("/api/pharmacy/:id", ...adminOnly, (req, res) => {
  const medicine = pharmacy.find((item) => item.id === req.params.id);

  if (!medicine) {
    return res.status(404).json({
      success: false,
      message: "Medicine not found.",
    });
  }

  const updated = {
    ...medicine,
    ...req.body,
    id: medicine.id,
  };

  if (
    Number(updated.quantity) < 0 ||
    Number(updated.price) < 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Quantity and price cannot be negative.",
    });
  }

  Object.assign(medicine, updated);
  saveJson(files.pharmacy, pharmacy);

  res.json({
    success: true,
    message: "Medicine updated successfully.",
    medicine,
  });
});

app.delete("/api/pharmacy/:id", ...adminOnly, (req, res) => {
  const exists = pharmacy.some((item) => item.id === req.params.id);

  if (!exists) {
    return res.status(404).json({
      success: false,
      message: "Medicine not found.",
    });
  }

  pharmacy = pharmacy.filter((item) => item.id !== req.params.id);
  saveJson(files.pharmacy, pharmacy);

  res.json({
    success: true,
    message: "Medicine deleted successfully.",
  });
});

// Pharmacy sale
app.post("/api/pharmacy/sale", ...adminOnly, (req, res) => {
  const { medicineId, quantity, paymentStatus, paymentMethod } = req.body;

  const medicine = pharmacy.find((item) => item.id === medicineId);
  const saleQuantity = Number(quantity);

  if (!medicine) {
    return res.status(404).json({
      success: false,
      message: "Medicine not found.",
    });
  }

  if (!Number.isInteger(saleQuantity) || saleQuantity <= 0) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid sale quantity.",
    });
  }

  if (medicine.quantity < saleQuantity) {
    return res.status(400).json({
      success: false,
      message: "Insufficient medicine stock.",
    });
  }

  const status = paymentStatus || "Unpaid";
  const method = paymentMethod || "";

  if (!["Paid", "Unpaid"].includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid payment status.",
    });
  }

  if (method && !["Cash", "UPI", "Card"].includes(method)) {
    return res.status(400).json({
      success: false,
      message: "Invalid payment method.",
    });
  }

  medicine.quantity -= saleQuantity;

  const sale = {
    id: makeId("SALE"),
    medicineId: medicine.id,
    medicineName: medicine.name,
    quantity: saleQuantity,
    unitPrice: medicine.price,
    totalAmount: medicine.price * saleQuantity,
    paymentStatus: status,
    paymentMethod: status === "Paid" ? method : "",
    createdAt: new Date().toISOString(),
  };

  pharmacySales.push(sale);

  if (status === "Paid") {
    financeRecords.push({
      id: makeId("FIN"),
      type: "Pharmacy Sale",
      description: `Pharmacy sale: ${medicine.name}`,
      amount: sale.totalAmount,
      paymentStatus: "Paid",
      paymentMethod: method,
      referenceId: sale.id,
      createdAt: new Date().toISOString(),
    });

    saveJson(files.finance, {
      expenses: financeExpenses,
      payments: financeRecords,
    });
  }

  saveJson(files.pharmacy, pharmacy);
  saveJson(files.pharmacySales, pharmacySales);

  res.status(201).json({
    success: true,
    message: "Pharmacy sale recorded successfully.",
    sale,
  });
});

app.get("/api/pharmacy/sales", ...adminOnly, (req, res) => {
  res.json({
    success: true,
    sales: pharmacySales,
  });
});

// -----------------------------------------------------
// 14. FINANCE MANAGEMENT
// -----------------------------------------------------

app.get("/api/finance", ...adminOnly, (req, res) => {
  const paidRecords = financeRecords.filter(
    (item) => item.paymentStatus === "Paid"
  );

  const totalRevenue = paidRecords.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );

  const unpaidAmount = financeRecords
    .filter((item) => item.paymentStatus === "Unpaid")
    .reduce((total, item) => total + Number(item.amount || 0), 0);

  res.json({
    success: true,
    records: financeRecords,
    expenses: financeExpenses,
    summary: {
      totalRevenue,
      unpaidAmount,
      totalRecords: financeRecords.length,
    },
  });
});

// Admin manually records a payment
app.post("/api/finance", ...adminOnly, (req, res) => {
  const {
    type,
    description,
    amount,
    paymentStatus,
    paymentMethod,
    referenceId,
  } = req.body;

  const numericAmount = Number(amount);

  if (
    !isNonEmptyString(type) ||
    !Number.isFinite(numericAmount) ||
    numericAmount <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid type and positive amount are required.",
    });
  }

  if (!["Paid", "Unpaid"].includes(paymentStatus)) {
    return res.status(400).json({
      success: false,
      message: "Payment status must be Paid or Unpaid.",
    });
  }

  const method = paymentMethod || "";

  if (
    paymentStatus === "Paid" &&
    !["Cash", "UPI", "Card"].includes(method)
  ) {
    return res.status(400).json({
      success: false,
      message: "Select Cash, UPI or Card for a paid record.",
    });
  }

  const record = {
    id: makeId("FIN"),
    type: type.trim(),
    description: description || "",
    amount: numericAmount,
    paymentStatus,
    paymentMethod: paymentStatus === "Paid" ? method : "",
    referenceId: referenceId || "",
    createdAt: new Date().toISOString(),
  };

  financeRecords.push(record);

  saveJson(files.finance, {
    expenses: financeExpenses,
    payments: financeRecords,
  });

  res.status(201).json({
    success: true,
    message: "Finance record added successfully.",
    record,
  });
});

// -----------------------------------------------------
// 15. DASHBOARD SUMMARY
// -----------------------------------------------------

app.get("/api/dashboard", ...adminOnly, (req, res) => {
  const totalPatients = users.filter(
    (user) => user.role === "patient"
  ).length;

  const totalDoctors = doctors.length;
  const totalAppointments = appointments.length;

  const pendingAppointments = appointments.filter(
    (item) => item.status === "Pending"
  ).length;

  const occupiedBeds = beds.filter(
    (item) => item.status === "Occupied"
  ).length;

  const availableBeds = beds.filter(
    (item) => item.status === "Available"
  ).length;

  const totalBloodUnits = bloodData.reduce(
    (total, item) => total + Number(item.units || 0),
    0
  );

  const totalMedicines = pharmacy.length;

  const lowStockMedicines = pharmacy.filter(
    (item) => Number(item.quantity) <= 10
  ).length;

  const pendingAmbulances = ambulances.filter(
    (item) => ["Requested", "Assigned", "On the Way"].includes(item.status)
  ).length;

  const paidFinanceRecords = financeRecords.filter(
    (item) => item.paymentStatus === "Paid"
  );

  const totalRevenue = paidFinanceRecords.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );

  const unpaidAmount = financeRecords
    .filter((item) => item.paymentStatus === "Unpaid")
    .reduce((total, item) => total + Number(item.amount || 0), 0);

  res.json({
    success: true,
    dashboard: {
      totalPatients,
      totalDoctors,
      totalAppointments,
      pendingAppointments,
      totalBeds: beds.length,
      occupiedBeds,
      availableBeds,
      totalBloodUnits,
      totalMedicines,
      lowStockMedicines,
      pendingAmbulances,
      totalRevenue,
      unpaidAmount,
    },
  });
});

// -----------------------------------------------------
// 16. 404 ROUTE
// -----------------------------------------------------

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// -----------------------------------------------------
// 17. ERROR HANDLER
// -----------------------------------------------------

app.use((error, req, res, next) => {
  console.error("Server Error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// -----------------------------------------------------
// 18. START SERVER
// -----------------------------------------------------

app.listen(PORT, () => {
  console.log("==========================================");
  console.log(" VIKSIT HEALTHCARE TECHNOLOGIES");
  console.log(" SMARTCARE BACKEND SERVER");
  console.log("==========================================");
  console.log(`Server running at: http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log("==========================================");
});