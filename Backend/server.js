const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const Student = require('./MODELS/Student.js');

dotenv.config();

const mongoURI = process.env.MONGO_URI;
const PORT = process.env.PORT || 5001;

// FIX 1: never keep a database URI in code. Fail clearly if it is missing.
if (!mongoURI) {
    console.error('MONGO_URI is not set. Add it to .env locally or to the Render environment.');
    process.exit(1);
}

const app = express();

// FIX 2: only allow your own frontend. Set FRONTEND_URL on Render, e.g.
// https://smart-attendence-system-gold.vercel.app  (no trailing slash)
// Several origins can be comma-separated. If unset, all origins are allowed.
const allowedOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map(s => s.trim())
    : null;
app.use(cors(allowedOrigins ? { origin: allowedOrigins } : undefined));

// FIX 3: a face descriptor is only 128 numbers, so 50mb is far too large.
app.use(express.json({ limit: '1mb' }));

// Health check: open /health to wake the Render server and test the database.
app.get('/health', (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({ ok: connected });
});

// FIX 4: dates in Indian time. toISOString() uses UTC, so before 5:30 AM IST
// it would return yesterday's date.
const todayIST = () =>
    new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // YYYY-MM-DD

// Route 1: Register a student with their face profile
app.post('/api/register', async (req, res) => {
    try {
        const { studentId, name, faceDescriptor } = req.body;

        // FIX 5: validate the input properly, not just "is it present"
        const id = typeof studentId === 'string' ? studentId.trim() : '';
        const fullName = typeof name === 'string' ? name.trim() : '';
        const validDescriptor =
            Array.isArray(faceDescriptor) &&
            faceDescriptor.length === 128 &&
            faceDescriptor.every(n => typeof n === 'number' && Number.isFinite(n));

        if (!id || !fullName || !validDescriptor) {
            return res.status(400).json({
                error: 'Valid studentId, name and a 128-number faceDescriptor are required.'
            });
        }

        await new Student({ studentId: id, name: fullName, faceDescriptor }).save();
        res.status(201).json({ message: 'Student registered successfully!' });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ error: 'Student ID already exists.' });
        }
        console.error('Register error:', error);
        res.status(500).json({ error: 'Server error while registering.' });
    }
});

// Route 2: Get all students (the frontend compares faces in the browser)
app.get('/api/students', async (req, res) => {
    try {
        const students = await Student.find({}, 'studentId name faceDescriptor');
        res.json(students);
    } catch (error) {
        console.error('List error:', error);
        res.status(500).json({ error: 'Server error while loading students.' });
    }
});

// Route 3: Mark attendance for a verified student
app.post('/api/attendance', async (req, res) => {
    try {
        const { studentId } = req.body;
        if (typeof studentId !== 'string' || !studentId.trim()) {
            return res.status(400).json({ error: 'studentId is required.' });
        }

        const today = todayIST();
        const student = await Student.findOne({ studentId }, 'name');
        if (!student) return res.status(404).json({ error: 'Student not found.' });

        // FIX 6: one atomic update. The old "check, then push, then save" could
        // add two records if two requests arrived at the same moment.
        const result = await Student.updateOne(
            { studentId, 'attendance.date': { $ne: today } },
            { $push: { attendance: { date: today } } }
        );

        if (result.matchedCount === 0) {
            return res.status(400).json({ message: 'Attendance already marked for today.' });
        }

        res.json({ message: `Attendance marked successfully for ${student.name}!` });
    } catch (error) {
        console.error('Attendance error:', error);
        res.status(500).json({ error: 'Server error while marking attendance.' });
    }
});

// FIX 7: start listening only after the database is connected.
mongoose.connect(mongoURI, { serverSelectionTimeoutMS: 10000 })
    .then(() => {
        console.log('MongoDB connected successfully');
        app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    })
    .catch(err => {
        console.error('MongoDB connection error:', err.message);
        process.exit(1);
    });
