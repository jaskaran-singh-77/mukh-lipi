const micBtn = document.getElementById('micBtn');
const statusBox = document.getElementById('status');
const idInput = document.getElementById('idInput');

// Text-to-Speech Helper
function speak(text) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'hi-IN'; // Default to Hindi accent/language
    window.speechSynthesis.speak(utterance);
}

// 1. Voice Recognition Setup
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = 'hi-IN'; // Capture Hindi/Indian English
    recognition.continuous = false;
    recognition.interimResults = false;

    micBtn.addEventListener('click', () => {
        if (micBtn.classList.contains('listening')) {
            recognition.stop();
        } else {
            recognition.start();
        }
    });

    recognition.onstart = () => {
        micBtn.classList.add('listening');
        micBtn.innerHTML = "🔴 Listening...";
        statusBox.innerText = "Listening... Speak clearly.";
    };

    recognition.onend = () => {
        micBtn.classList.remove('listening');
        micBtn.innerHTML = "🎤 <br> Tap to Speak";
    };

    recognition.onresult = async (event) => {
        const transcript = event.results[0][0].transcript;
        statusBox.innerText = `You said: "${transcript}"`;
        speak("Processing your request...");
        
        // Send to Backend
        await processVoiceInput(transcript);
    };

    recognition.onerror = (event) => {
        statusBox.innerText = "Error: " + event.error;
        micBtn.classList.remove('listening');
    };
} else {
    statusBox.innerText = "Browser does not support Voice Recognition.";
}

// 2. Process Voice with Backend
async function processVoiceInput(text) {
    try {
        const response = await fetch('/api/process-voice', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ transcript: text })
        });

        const data = await response.json();
        fillForm(data);
        speak("I have filled the form based on what you said.");

    } catch (error) {
        console.error(error);
        statusBox.innerText = "Error processing voice.";
    }
}

// 3. Process ID Card Image
idInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    statusBox.innerText = "Scanning ID card...";
    speak("Scanning your ID card, please wait.");

    const formData = new FormData();
    formData.append('idImage', file);

    try {
        const response = await fetch('/api/scan-id', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        fillForm(data);
        speak("I have extracted details from your ID.");

    } catch (error) {
        console.error(error);
        statusBox.innerText = "Error scanning ID.";
    }
});

// Helper to fill form fields
function fillForm(data) {
    if (data.name) document.getElementById('name').value = data.name;
    if (data.age) document.getElementById('age').value = data.age;
    if (data.city) document.getElementById('city').value = data.city;
    if (data.purpose) document.getElementById('purpose').value = data.purpose;
}
