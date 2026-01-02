require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serve frontend files

// Configure Multer for image uploads
const upload = multer({ dest: 'uploads/' });

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Helper to clean up uploaded files
const cleanupFile = (path) => {
    try {
        fs.unlinkSync(path);
    } catch (err) {
        console.error('Error deleting file:', err);
    }
};

// API: Process Voice Transcript
app.post('/api/process-voice', async (req, res) => {
    try {
        const { transcript } = req.body;
        if (!transcript) {
            return res.status(400).json({ error: 'No transcript provided' });
        }

        const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
        
        const prompt = `
        You are an AI assistant for illiterate users filling out a government form.
        Extract the following details from the user's speech and return them in strictly valid JSON format:
        {
            "name": "User's full name",
            "age": "User's age (number)",
            "city": "User's city",
            "purpose": "Reason for application (e.g., Birth Certificate, Loan, etc.)"
        }
        
        If a field is missing, set it to null.
        User said: "${transcript}"
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        
        // Clean markdown code blocks if present
        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
        
        res.json(JSON.parse(jsonStr));

    } catch (error) {
        console.error('Gemini Voice Error:', error);
        res.status(500).json({ error: 'Failed to process voice input' });
    }
});

// API: Process ID Card Image
app.post('/api/scan-id', upload.single('idImage'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No image uploaded' });
        }

        const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
        
        // Read file and convert to base64
        const imageBuffer = fs.readFileSync(req.file.path);
        const imageBase64 = imageBuffer.toString('base64');

        const prompt = `
        Analyze this ID card image. Extract the Name, Date of Birth (calculate approximate age if needed), and Address/City.
        Return strictly valid JSON:
        {
            "name": "Name on ID",
            "age": "Age derived from DOB",
            "city": "City extracted from address",
            "id_type": "Type of ID (e.g., Aadhaar, PAN, etc.)"
        }
        `;

        const imagePart = {
            inlineData: {
                data: imageBase64,
                mimeType: req.file.mimetype
            }
        };

        const result = await model.generateContent([prompt, imagePart]);
        const response = await result.response;
        const text = response.text();

        cleanupFile(req.file.path);

        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
        res.json(JSON.parse(jsonStr));

    } catch (error) {
        console.error('Gemini Vision Error:', error);
        if (req.file) cleanupFile(req.file.path);
        res.status(500).json({ error: 'Failed to scan ID' });
    }
});

app.listen(port, () => {
    console.log(`Mukh-Lipi Server running at http://localhost:${port}`);
});
