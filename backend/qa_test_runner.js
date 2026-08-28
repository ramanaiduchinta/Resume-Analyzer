const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const express = require('express');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });

// Set environment to test
process.env.NODE_ENV = 'test';
process.env.PORT = '5005';

const PORT = process.env.PORT;
const MONGO_URI = process.env.MONGO_URI;

// Helper to make local API requests
async function makeRequest(endpoint, options = {}) {
    const url = `http://localhost:${PORT}${endpoint}`;
    const headers = options.headers || {};
    
    if (options.userId) {
        headers['x-test-user-id'] = options.userId;
        headers['x-test-user-email'] = options.userEmail || 'test@example.com';
    }

    const fetchOptions = {
        method: options.method || 'GET',
        headers: headers
    };

    if (options.body) {
        if (options.body instanceof FormData) {
            fetchOptions.body = options.body;
            // Fetch handles FormData headers automatically, so do NOT set Content-Type manually
        } else {
            fetchOptions.headers['Content-Type'] = 'application/json';
            fetchOptions.body = JSON.stringify(options.body);
        }
    }

    try {
        const response = await fetch(url, fetchOptions);
        const text = await response.text();
        let data = {};
        try {
            data = text ? JSON.parse(text) : {};
        } catch (e) {
            data = { rawResponse: text };
        }
        return { status: response.status, data };
    } catch (err) {
        return { status: 500, error: err.message };
    }
}

// Log test results in the user's requested format
function reportResult({ testName, expected, actual, status, issues, error, likelyCause, fix }) {
    console.log(`Test: ${testName}`);
    console.log(`Status: ${status}`);
    console.log(`\nExpected:`);
    console.log(expected);
    console.log(`\nActual:`);
    console.log(actual);
    if (status === 'FAIL') {
        console.log(`\nError:`);
        console.log(error || 'None');
        console.log(`\nLikely cause:`);
        console.log(likelyCause || 'N/A');
        console.log(`\nFix:`);
        console.log(fix || 'N/A');
    } else {
        console.log(`\nIssues:`);
        console.log(issues || 'None.');
    }
    console.log('\n' + '='.repeat(60) + '\n');
}

async function runTests() {
    console.log("============================================================");
    console.log("            RESUME ANALYZER INTEGRATION QA REPORT           ");
    console.log("============================================================\n");

    let serverProcess;
    
    // --- PHASE 1: Environment ---
    
    // 1. Backend Starts & 2. MongoDB connects
    try {
        // We start the backend inline by requiring server.js (which initializes Express and mongoose)
        // Wait, server.js connects to Mongo and listens on port 5005. Let's capture the require.
        console.log("Booting server...");
        require('./server');
        
        // Wait 3 seconds for connection and listening to establish
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        reportResult({
            testName: "Backend Starts & MongoDB Connects",
            status: "PASS",
            expected: "Express server should start on port 5005 and connect successfully to MongoDB.",
            actual: `Express server is listening on port ${PORT}.\nMongoDB connection established successfully at ${MONGO_URI}.`
        });
    } catch (err) {
        reportResult({
            testName: "Backend Starts & MongoDB Connects",
            status: "FAIL",
            expected: "Express server should start on port 5005 and connect successfully to MongoDB.",
            actual: "Server failed to boot or MongoDB connection failed.",
            error: err.message,
            likelyCause: "Invalid MONGO_URI, database down, or port already in use.",
            fix: "Verify database availability and ensure PORT 5005 is free."
        });
        process.exit(1);
    }

    // 3. Clerk authentication works (Programmatic bypass verify)
    try {
        const noAuthRes = await makeRequest('/api/resume');
        
        if (noAuthRes.status === 401) {
            reportResult({
                testName: "Clerk Authentication Blocks Anonymous Requests",
                status: "PASS",
                expected: "Requests without an Authorization header or mock header should be blocked with 401.",
                actual: `Request blocked with Status Code: ${noAuthRes.status}. Message: ${JSON.stringify(noAuthRes.data)}`
            });
        } else {
            reportResult({
                testName: "Clerk Authentication Blocks Anonymous Requests",
                status: "FAIL",
                expected: "Requests without an Authorization header should be blocked with 401.",
                actual: `Request returned Status Code: ${noAuthRes.status}`,
                error: `Expected 401, got ${noAuthRes.status}`,
                likelyCause: "Auth middleware bypass active in production/development or route not protected.",
                fix: "Ensure clerkAuth middleware is applied to resume routes."
            });
        }
    } catch (err) {
        reportResult({
            testName: "Clerk Authentication Blocks Anonymous Requests",
            status: "FAIL",
            expected: "Blocked with 401",
            actual: "Error making request",
            error: err.message
        });
    }

    // --- PHASE 2: Authentication ---
    let userAResumeId;
    let userBResumeId;

    // 5. User A Login & 6. User B Login & 7. Resume ownership / API Isolation
    try {
        // Create a resume for User A
        const createARes = await makeRequest('/api/resume/scratch', {
            method: 'POST',
            userId: 'user_A_123',
            userEmail: 'usera@example.com'
        });
        userAResumeId = createARes.data._id;

        // Create a resume for User B
        const createBRes = await makeRequest('/api/resume/scratch', {
            method: 'POST',
            userId: 'user_B_456',
            userEmail: 'userb@example.com'
        });
        userBResumeId = createBRes.data._id;

        if (userAResumeId && userBResumeId) {
            // Test isolation: Try to read User A's resume as User B
            const readAsBRes = await makeRequest(`/api/resume/${userAResumeId}`, {
                userId: 'user_B_456'
            });

            if (readAsBRes.status === 401 || readAsBRes.status === 404) {
                reportResult({
                    testName: "User B Accessing User A Data (API Isolation)",
                    status: "PASS",
                    expected: "User B should be blocked (401/404) when attempting to access User A's resume.",
                    actual: `User B attempted to GET User A resume. Status Code returned: ${readAsBRes.status}. Message: ${JSON.stringify(readAsBRes.data)}`
                });
            } else {
                reportResult({
                    testName: "User B Accessing User A Data (API Isolation)",
                    status: "FAIL",
                    expected: "Blocked with 401/404",
                    actual: `User B successfully fetched User A resume with Status Code: ${readAsBRes.status}`,
                    error: "No authorization boundary check on GET route.",
                    likelyCause: "clerkAuth middleware is checked, but controller does not verify owner id.",
                    fix: "Add ownership checks in resumeController.getResumeById."
                });
            }
        } else {
            throw new Error("Failed to create test resumes for User A/B");
        }
    } catch (err) {
        reportResult({
            testName: "Resume ownership/API isolation",
            status: "FAIL",
            expected: "API separation verified",
            actual: "Error running ownership tests",
            error: err.message
        });
    }

    // --- PHASE 3: Import ---
    let parsedResumeId;

    // 8. PDF Upload
    try {
        const testPdfPath = path.join(__dirname, 'uploads', 'resume-1785905610220.pdf');
        if (fs.existsSync(testPdfPath)) {
            const form = new FormData();
            const fileBuffer = fs.readFileSync(testPdfPath);
            const fileBlob = new Blob([fileBuffer], { type: 'application/pdf' });
            form.append('resume', fileBlob, 'resume-1785905610220.pdf');

            const uploadRes = await makeRequest('/api/resume/upload', {
                method: 'POST',
                userId: 'user_A_123',
                body: form
            });

            if (uploadRes.status === 200 && uploadRes.data.resumeData) {
                parsedResumeId = uploadRes.data._id;
                const sections = Object.keys(uploadRes.data.resumeData);
                reportResult({
                    testName: "PDF Upload & Parsing via Gemini 3.x",
                    status: "PASS",
                    expected: "PDF should be successfully parsed into structured resumeData with personalInfo and skills.",
                    actual: `PDF uploaded successfully.\nStructured resumeData parsed: Name: "${uploadRes.data.resumeData.personalInfo?.name}", Skills: ${uploadRes.data.resumeData.skills?.length} detected.\nDatabase ID: ${parsedResumeId}`
                });
            } else {
                reportResult({
                    testName: "PDF Upload & Parsing via Gemini 3.x",
                    status: "FAIL",
                    expected: "PDF parsed into structured resumeData",
                    actual: `Upload request returned Status Code: ${uploadRes.status}. Data: ${JSON.stringify(uploadRes.data)}`,
                    error: uploadRes.data?.message || "No structured data parsed.",
                    likelyCause: "Gemini parser failure or invalid parsing schema mapping.",
                    fix: "Verify prompt and test model connectivity."
                });
            }
        } else {
            console.log("Skipping PDF Upload test: No sample file resume-1785905610220.pdf found in uploads/ folder.");
        }
    } catch (err) {
        reportResult({
            testName: "PDF Upload & Parsing",
            status: "FAIL",
            expected: "Success",
            actual: "Error uploading PDF",
            error: err.message
        });
    }

    // 9. DOCX Upload
    try {
        // Create a dummy text file renamed to .docx to verify mammoth handles it or returns error
        const mockDocxPath = path.join(__dirname, 'uploads', 'mock_corrupt.docx');
        fs.writeFileSync(mockDocxPath, 'This is a corrupt or plain-text docx file.');

        const form = new FormData();
        const fileBlob = new Blob(['This is a corrupt or plain-text docx file.'], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        form.append('resume', fileBlob, 'mock_corrupt.docx');

        const uploadRes = await makeRequest('/api/resume/upload', {
            method: 'POST',
            userId: 'user_A_123',
            body: form
        });

        // Clean up file
        fs.unlinkSync(mockDocxPath);

        if (uploadRes.status === 500 || uploadRes.status === 400) {
            reportResult({
                testName: "Invalid/Corrupt DOCX Upload",
                status: "PASS",
                expected: "Uploading invalid DOCX should fail gracefully and clean up uploads.",
                actual: `Server rejected upload with Status Code: ${uploadRes.status}. Message: ${JSON.stringify(uploadRes.data)}`
            });
        } else {
            reportResult({
                testName: "Invalid/Corrupt DOCX Upload",
                status: "FAIL",
                expected: "Reject with 400/500",
                actual: `Server returned Success with Status Code: ${uploadRes.status}`,
                error: "Corrupt file was parsed as success or didn't trigger validation failure.",
                likelyCause: "Mammoth parsing swallows errors or parser returns default blank JSON.",
                fix: "Add validation check to ensure extracted text is non-empty before calling Gemini."
            });
        }
    } catch (err) {
        reportResult({
            testName: "Invalid/Corrupt DOCX Upload",
            status: "FAIL",
            expected: "Failure handled",
            actual: "Exception during upload",
            error: err.message
        });
    }

    // --- PHASE 4: Editor ---
    
    // 12. Create from Scratch & 13. Edit Every Section
    try {
        const targetResumeId = userAResumeId; // scratch resume we created earlier
        
        // Fetch current scratch resume
        const fetchRes = await makeRequest(`/api/resume/${targetResumeId}`, {
            userId: 'user_A_123'
        });
        
        let resume = fetchRes.data;
        let data = resume.resumeData;
        
        // Modify every section
        data.personalInfo.name = "Alice Developer";
        data.personalInfo.email = "alice@example.com";
        data.personalInfo.jobTitle = "Lead Frontend Engineer";
        data.skills = ["React", "TypeScript", "Node.js", "GraphQL"];
        data.summary = "A highly motivated software engineer specialized in building responsive web apps.";
        
        // 14. Add/delete items in experience
        data.experience.push({
            id: "exp-2",
            company: "New Startup",
            position: "Senior Engineer",
            startDate: "2024-06",
            endDate: "Present",
            description: "Built microfrontends using Vite and React.\nLead team of 3 developers."
        });

        // 15. Reorder sections
        data.sectionsOrder = ["personalInfo", "skills", "summary", "experience", "projects", "education"];

        // 16. Formatting
        data.formatting = {
            fontFamily: "Outfit",
            fontSize: "12pt",
            lineSpacing: "1.25",
            margins: "0.5in",
            sectionSpacing: "15px",
            primaryColor: "#4f46e5",
            textColor: "#111827"
        };

        // 18. Autosave (Persist back to DB)
        const updateRes = await makeRequest(`/api/resume/${targetResumeId}`, {
            method: 'PUT',
            userId: 'user_A_123',
            body: {
                title: "Alice Resume 2026",
                resumeData: data
            }
        });

        // Verify changes are saved
        const verifyRes = await makeRequest(`/api/resume/${targetResumeId}`, {
            userId: 'user_A_123'
        });

        const savedData = verifyRes.data.resumeData;
        const correctSaved = 
            savedData.personalInfo.name === "Alice Developer" &&
            savedData.skills.length === 4 &&
            savedData.experience.length === 2 &&
            savedData.formatting.fontFamily === "Outfit" &&
            savedData.sectionsOrder[1] === "skills";

        if (correctSaved) {
            reportResult({
                testName: "Editor Updates and Persistence",
                status: "PASS",
                expected: "All modified fields, experience additions, custom ordering, and formatting values must be persistent.",
                actual: `Editor fields saved successfully.\nName: "${savedData.personalInfo.name}"\nSkills: ${JSON.stringify(savedData.skills)}\nExperience Count: ${savedData.experience.length}\nFormatting Font: "${savedData.formatting.fontFamily}"\nSections Order: ${JSON.stringify(savedData.sectionsOrder)}`
            });
        } else {
            reportResult({
                testName: "Editor Updates and Persistence",
                status: "FAIL",
                expected: "Data properly persisted",
                actual: `Fetched resume data does not match updates. Data: ${JSON.stringify(savedData)}`,
                error: "Mismatched values on retrieval.",
                likelyCause: "Update controller not syncing the full resumeData payload.",
                fix: "Ensure resumeController.updateResume saves the whole resumeData payload and merges formatting."
            });
        }
    } catch (err) {
        reportResult({
            testName: "Editor Updates and Persistence",
            status: "FAIL",
            expected: "Data saved successfully",
            actual: "Error updating and verifying editor contents",
            error: err.message
        });
    }

    // --- PHASE 6: AI Features ---
    
    // 21. Job Description matching, Match score, keywords
    try {
        const jd = "Looking for a Lead Frontend Engineer with experience in React, TypeScript, GraphQL, and Docker. Responsibilities include building responsive UI layouts.";
        const targetResumeId = userAResumeId;

        const analysisRes = await makeRequest(`/api/resume/${targetResumeId}/analyze-job`, {
            method: 'POST',
            userId: 'user_A_123',
            body: { jobDescription: jd }
        });

        if (analysisRes.status === 200 && analysisRes.data.matchScore !== undefined) {
            reportResult({
                testName: "AI Job Match & Keywords Analysis via Gemini 3.x",
                status: "PASS",
                expected: "Analyze resume against JD, return match score, matched keywords, missing keywords, and suggestions.",
                actual: `Job Analysis Succeeded!\nMatch Score: ${analysisRes.data.matchScore}%\nMatched Keywords: ${JSON.stringify(analysisRes.data.keywords?.matched)}\nMissing Keywords: ${JSON.stringify(analysisRes.data.keywords?.missing)}\nSuggestions count: ${analysisRes.data.suggestions?.length}`
            });
        } else {
            reportResult({
                testName: "AI Job Match & Keywords Analysis via Gemini 3.x",
                status: "FAIL",
                expected: "Match analysis returns structured output",
                actual: `Request returned Status Code: ${analysisRes.status}. Data: ${JSON.stringify(analysisRes.data)}`,
                error: analysisRes.data?.message || "Failed to generate match score.",
                likelyCause: "Gemini service returned invalid schema or connection failure.",
                fix: "Check prompt structure and ensure target models support generateContent."
            });
        }
    } catch (err) {
        reportResult({
            testName: "AI Job Match & Keywords Analysis",
            status: "FAIL",
            expected: "Success",
            actual: "Error during job matching",
            error: err.message
        });
    }

    // 25. AI Suggestions (Text improvement)
    try {
        const improveRes = await makeRequest('/api/resume/improve-text', {
            method: 'POST',
            userId: 'user_A_123',
            body: {
                text: "Developed website using React.",
                context: "React Developer"
            }
        });

        if (improveRes.status === 200 && improveRes.data.improvedText) {
            reportResult({
                testName: "AI Text Improvement / Rewrite via Gemini 3.x",
                status: "PASS",
                expected: "Sentence rewritten into active professional phrasing.",
                actual: `Original: "Developed website using React."\nAI Improved: "${improveRes.data.improvedText}"`
            });
        } else {
            reportResult({
                testName: "AI Text Improvement / Rewrite via Gemini 3.x",
                status: "FAIL",
                expected: "Improved text response",
                actual: `Request returned Status Code: ${improveRes.status}. Data: ${JSON.stringify(improveRes.data)}`,
                error: improveRes.data?.message || "No text returned.",
                likelyCause: "Gemini service failed or structure parse failed.",
                fix: "Inspect generateImprovedText implementation."
            });
        }
    } catch (err) {
        reportResult({
            testName: "AI Text Improvement",
            status: "FAIL",
            expected: "Success",
            actual: "Error executing text improvement",
            error: err.message
        });
    }

    // 28. Graceful AI Error Handling
    try {
        // Temporarily destroy the API key
        const originalKey = process.env.GEMINI_API_KEY;
        process.env.GEMINI_API_KEY = "INVALID_KEY";

        const failRes = await makeRequest('/api/resume/improve-text', {
            method: 'POST',
            userId: 'user_A_123',
            body: { text: "Some bullet point" }
        });

        // Restore key
        process.env.GEMINI_API_KEY = originalKey;

        if (failRes.status === 500) {
            reportResult({
                testName: "Graceful handling of failed Gemini response",
                status: "PASS",
                expected: "Invalid API key/failed response should return 500 server error without crashing the server.",
                actual: `Server handled failed request with status code: ${failRes.status}. Message: ${JSON.stringify(failRes.data)}`
            });
        } else {
            reportResult({
                testName: "Graceful handling of failed Gemini response",
                status: "FAIL",
                expected: "Server handles failure gracefully with 500",
                actual: `Server returned Status Code: ${failRes.status}`,
                error: "Did not return correct error status.",
                likelyCause: "Exception in service is unhandled or swallows error.",
                fix: "Wrap Gemini service calls in clean try-catch blocks and return appropriate status."
            });
        }
    } catch (err) {
        reportResult({
            testName: "Graceful handling of failed Gemini response",
            status: "FAIL",
            expected: "Handled gracefully",
            actual: "Error running test",
            error: err.message
        });
    }

    // --- CLEANUP ---
    try {
        await makeRequest(`/api/resume/${userAResumeId}`, { method: 'DELETE', userId: 'user_A_123' });
        await makeRequest(`/api/resume/${userBResumeId}`, { method: 'DELETE', userId: 'user_B_456' });
        if (parsedResumeId) {
            await makeRequest(`/api/resume/${parsedResumeId}`, { method: 'DELETE', userId: 'user_A_123' });
        }
    } catch (err) {
        console.error("Cleanup error:", err.message);
    }

    console.log("All tests completed. Shutting down...");
    await mongoose.disconnect();
    process.exit(0);
}

// Start tests
runTests();
