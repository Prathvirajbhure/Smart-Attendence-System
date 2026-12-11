# Smart Attendance System (Blink Liveness Proof)

A full-stack **MERN** web application that automates attendance tracking using **browser-based (Edge-AI) facial recognition** and **real-time blink liveness detection**. By running neural networks directly in the client's browser with `face-api.js`, the system minimizes server latency, prevents proxy attendance via photo/screen spoofing, and protects privacy by storing 128-dimensional mathematical face descriptors instead of raw images.

- **Live Frontend:** [smart-attendence-system-gold.vercel.app](https://smart-attendence-system-gold.vercel.app)
- **Live Backend API:** [smart-attendence-system-1-y8g4.onrender.com](https://smart-attendence-system-1-y8g4.onrender.com)

> **Note:** The backend is hosted on Render's free tier and may take ~50–60 seconds to wake up after 15 minutes of inactivity.

---

## Features

- **Privacy-First Registration:** Converts each student's face into a 128-point floating-point vector (embedding) rather than saving photographs.
- **Anti-Spoofing Liveness Detection:** Maps 68 facial landmarks and computes the **Eye Aspect Ratio (EAR)** in real time—attendance is only processed after detecting a natural blink (`EAR < 0.22`).
- **Real-Time Face Verification:** Compares the live facial descriptor against registered MongoDB Atlas records using **Euclidean distance** (`threshold < 0.6`).
- **Client-Side Edge-AI:** Executes `SsdMobilenetv1`, `FaceLandmark68Net`, and `FaceRecognitionNet` directly in the browser via WebGL.
- **Automated Cloud Logging:** Records verified attendance entries with timestamps in MongoDB Atlas.

---

## How It Works

1. **Initialization:** On page load, the frontend asynchronously downloads the three `face-api.js` models from `/models` and fetches registered student descriptors from the backend.
2. **Registration:** Entering a Student ID and Full Name captures the live face, extracts its 128-dimensional descriptor array, and saves it to MongoDB Atlas.
3. **Liveness Check (Blink Detection):** A continuous tracking loop calculates the Eye Aspect Ratio every ~100ms:
   ```text
   EAR = (||p2 - p6|| + ||p3 - p5||) / (2 * ||p1 - p4||)
   ```
   When eyes are open, EAR stays around `~0.28–0.30`. A drop below `0.22` confirms a live human blink.
4. **Verification:** Immediately after a blink, the system computes the Euclidean distance between the live descriptor and stored descriptors. The closest match below `0.6` is verified.
5. **Logging:** The frontend sends the verified `studentId` to the backend, which stores the timestamped attendance log in MongoDB Atlas and resets the scanner for the next user.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React.js, Vite, `react-webcam`, Axios |
| **Machine Learning** | `face-api.js` (`SsdMobilenetv1`, `FaceLandmark68Net`, `FaceRecognitionNet`) |
| **Backend** | Node.js, Express.js, Mongoose, CORS, dotenv |
| **Database** | MongoDB Atlas |
| **Deployment** | Vercel (Frontend), Render (Backend) |

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/students` | Fetch all registered student profiles and face descriptors |
| `POST` | `/api/register` | Register a new student with `studentId`, `name`, and `faceDescriptor` |
| `POST` | `/api/attendance` | Log timestamped attendance for a verified `studentId` |

---

## Project Structure

```text
Smart-Attendence-System/
├── Backend/
│   ├── server.js          # Express server, MongoDB connection, API routes
│   ├── package.json
│   └── .env               # Environment variables (not committed)
└── Frontend/
    ├── public/
    │   └── models/        # Pre-trained face-api.js weights & manifests
    ├── src/
    │   └── App.jsx        # Webcam feed, EAR liveness logic, verification UI
    ├── index.html
    └── package.json
```

---

## Run Locally

### Prerequisites
- Node.js installed
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (with your IP or `0.0.0.0/0` whitelisted under **Network Access**)
- A working webcam with browser permissions enabled

### 1. Clone the repository
```bash
git clone [https://github.com/Prathvirajbhure/Smart-Attendence-System.git](https://github.com/Prathvirajbhure/Smart-Attendence-System.git)
cd Smart-Attendence-System
```

### 2. Start the Backend (Terminal 1)
```bash
cd Backend
npm install
```

Create a `.env` file inside the `Backend/` folder:
```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/smart_attendance?retryWrites=true&w=majority
```
*(If your password contains special characters like `@`, URL-encode them—e.g., replace `@` with `%40`.)*

Run the server:
```bash
node server.js
```
The backend will start on `http://localhost:5001`.

### 3. Start the Frontend (Terminal 2)
```bash
cd Frontend
npm install
npm run dev
```
Open the local URL shown in the terminal (typically `http://localhost:5173`).

> For local-only testing, update the API base URLs in `Frontend/src/App.jsx` to point to `http://localhost:5001`.

---

## Future Enhancements

- **Multi-Factor Authentication (MFA):** Require a Student ID/PIN alongside the face scan to handle identical twin edge cases.
- **Admin Dashboard:** A dedicated `/admin` view with attendance tables, filters, CSV export, and analytics charts.
- **Automated Alerts:** Email/SMS notifications for absentees using Nodemailer or Twilio.
- **3D Depth Sensing:** Support depth-sensing cameras for hardware-level anti-spoofing.

---

## Author

- **Prathviraj Bhure** — [@Prathvirajbhure](https://github.com/Prathvirajbhure)
