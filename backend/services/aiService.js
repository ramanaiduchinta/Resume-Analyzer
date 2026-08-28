const fs = require('fs');
const pdf = require('pdf-parse');
const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI;
let currentApiKey;

const initializeAI = () => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
        throw new Error("GEMINI_API_KEY is missing from environment variables.");
    }
    if (!genAI || currentApiKey !== key) {
        genAI = new GoogleGenerativeAI(key);
        currentApiKey = key;
    }
};

const validateAndRepairSchema = (data, rawText) => {
    const repaired = {
        personalInfo: {
            name: data?.personalInfo?.name || "New Candidate",
            email: data?.personalInfo?.email || "",
            phone: data?.personalInfo?.phone || "",
            location: data?.personalInfo?.location || "",
            linkedin: data?.personalInfo?.linkedin || "",
            github: data?.personalInfo?.github || "",
            website: data?.personalInfo?.website || "",
            jobTitle: data?.personalInfo?.jobTitle || "Professional Title"
        },
        summary: data?.summary || (rawText ? rawText.substring(0, 300) + "..." : "Professional summary placeholder."),
        skills: Array.isArray(data?.skills) ? data.skills : [],
        experience: Array.isArray(data?.experience) ? data.experience.map((e, idx) => ({
            id: e.id || `exp-${idx + 1}`,
            company: e.company || "Company Name",
            position: e.position || "Position",
            startDate: e.startDate || "",
            endDate: e.endDate || "",
            description: e.description || ""
        })) : [],
        projects: Array.isArray(data?.projects) ? data.projects.map((p, idx) => ({
            id: p.id || `proj-${idx + 1}`,
            name: p.name || "Project Name",
            description: p.description || "",
            technologies: Array.isArray(p.technologies) ? p.technologies : [],
            link: p.link || ""
        })) : [],
        education: Array.isArray(data?.education) ? data.education.map((e, idx) => ({
            id: e.id || `edu-${idx + 1}`,
            school: e.school || "University/School",
            degree: e.degree || "",
            fieldOfStudy: e.fieldOfStudy || "",
            startDate: e.startDate || "",
            endDate: e.endDate || "",
            description: e.description || ""
        })) : [],
        certifications: Array.isArray(data?.certifications) ? data.certifications.map((c, idx) => ({
            id: c.id || `cert-${idx + 1}`,
            name: c.name || "Certification Name",
            issuer: c.issuer || "",
            date: c.date || ""
        })) : [],
        achievements: Array.isArray(data?.achievements) ? data.achievements.map((a, idx) => ({
            id: a.id || `ach-${idx + 1}`,
            title: a.title || "Achievement",
            date: a.date || ""
        })) : [],
        sectionsOrder: Array.isArray(data?.sectionsOrder) ? data.sectionsOrder : [
            "personalInfo", "summary", "skills", "experience", "projects", "education", "certifications", "achievements"
        ],
        formatting: {
            fontFamily: data?.formatting?.fontFamily || "Arial",
            fontSize: data?.formatting?.fontSize || "11pt",
            lineSpacing: data?.formatting?.lineSpacing || "1.15",
            margins: data?.formatting?.margins || "0.75in",
            sectionSpacing: data?.formatting?.sectionSpacing || "12px",
            primaryColor: data?.formatting?.primaryColor || "#333333",
            textColor: data?.formatting?.textColor || "#1f2937"
        }
    };
    return repaired;
};

const parseResumeToJSON = async (text) => {
    initializeAI();
    
    const prompt = `
You are an expert Applicant Tracking System (ATS) resume parser. Analyze the following raw text extracted from a resume and convert it into a structured JSON object according to the schema below. 
Do not hallucinate or invent any work history, skills, or education. If a field is not present in the text, leave it empty (empty string, empty array, or null as appropriate).

JSON Schema:
{
  "personalInfo": {
    "name": "Candidate's full name",
    "email": "Email address",
    "phone": "Phone number",
    "location": "City, State or City, Country",
    "linkedin": "LinkedIn profile URL or username",
    "github": "GitHub profile URL or username",
    "website": "Personal website or portfolio URL",
    "jobTitle": "Job title / Target position"
  },
  "summary": "Professional summary paragraph",
  "skills": ["Skill 1", "Skill 2", ...],
  "experience": [
    {
      "id": "exp-1",
      "company": "Company Name",
      "position": "Job Title",
      "startDate": "Start Date",
      "endDate": "End Date",
      "description": "Responsibilities and achievements as a single string. Separate bullet points with actual newline characters (\\n)."
    }
  ],
  "projects": [
    {
      "id": "proj-1",
      "name": "Project Name",
      "description": "Details about the project, responsibilities, etc. Separate bullet points with actual newline characters (\\n).",
      "technologies": ["React", "Node.js", ...],
      "link": "Project URL if any"
    }
  ],
  "education": [
    {
      "id": "edu-1",
      "school": "University or School Name",
      "degree": "Degree (e.g., B.S., M.S.)",
      "fieldOfStudy": "Major or Field of Study",
      "startDate": "Start Date",
      "endDate": "End Date",
      "description": "GPA, honors, courses, or notes"
    }
  ],
  "certifications": [
    {
      "id": "cert-1",
      "name": "Certification Name",
      "issuer": "Issuing Organization",
      "date": "Date obtained"
    }
  ],
  "achievements": [
    {
      "id": "ach-1",
      "title": "Achievement details",
      "date": "Date"
    }
  ],
  "sectionsOrder": ["personalInfo", "summary", "skills", "experience", "projects", "education", "certifications", "achievements"],
  "formatting": {
    "fontFamily": "Arial",
    "fontSize": "11pt",
    "lineSpacing": "1.15",
    "margins": "0.75in",
    "sectionSpacing": "12px",
    "primaryColor": "#333333",
    "textColor": "#1f2937"
  }
}

Important Instructions:
1. Generate unique IDs for arrays like experience, projects, education, certifications, and achievements in the format "exp-1", "proj-1", etc.
2. For descriptions in experience and projects, represent bullet points as a single string separated by newlines (\\n).
3. Do not include markdown code block styling (like \`\`\`json) in your response. Return ONLY the raw JSON string.

Resume Text:
${text}
`;

    const modelsToTry = ["gemini-3.6-flash", "gemini-3.5-flash"];
    let resultText = "";
    for (const modelName of modelsToTry) {
        for (let attempt = 1; attempt <= 2; attempt++) {
            try {
                console.log(`Parsing resume with model: ${modelName} (attempt ${attempt})`);
                const model = genAI.getGenerativeModel({ model: modelName });
                const response = await model.generateContent(prompt);
                resultText = response.response.text();
                if (resultText) break;
            } catch (e) {
                console.warn(`Model ${modelName} attempt ${attempt} parsing failed: ${e.message}`);
                if (attempt < 2) {
                    await new Promise(res => setTimeout(res, 1000));
                }
            }
        }
        if (resultText) break;
    }

    if (!resultText) {
        throw new Error("Failed to parse resume with any available Gemini model.");
    }

    let jsonStr = resultText.trim();
    if (jsonStr.startsWith("```")) {
        jsonStr = jsonStr.replace(/^```(json)?/, "").replace(/```$/, "").trim();
    }

    let parsed;
    try {
        parsed = JSON.parse(jsonStr);
    } catch (err) {
        console.error("JSON parsing error, attempting block extraction:", err);
        const match = jsonStr.match(/\{[\s\S]*\}/);
        if (match) {
            try {
                parsed = JSON.parse(match[0]);
            } catch (innerErr) {
                throw new Error("Gemini returned invalid JSON structure.");
            }
        } else {
            throw new Error("No JSON structure found in Gemini response.");
        }
    }

    return validateAndRepairSchema(parsed, text);
};

const extractFallbackResumeData = (text) => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const phoneMatch = text.match(/(\+?\d[\d\s\-().]{7,}\d)/);
    const linkedinMatch = text.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
    const githubMatch = text.match(/github\.com\/[a-zA-Z0-9_-]+/i);

    const nameCandidate = lines[0] || "Candidate";

    return validateAndRepairSchema({
        personalInfo: {
            name: nameCandidate,
            email: emailMatch ? emailMatch[0] : "",
            phone: phoneMatch ? phoneMatch[0] : "",
            location: "",
            linkedin: linkedinMatch ? linkedinMatch[0] : "",
            github: githubMatch ? githubMatch[0] : "",
            website: "",
            jobTitle: "Software Professional"
        },
        summary: text.substring(0, 300) + "..."
    }, text);
};

const analyzeResume = async (filePath) => {
    try {
        const dataBuffer = fs.readFileSync(filePath);
        const data = await pdf(dataBuffer);
        const text = data.text;

        try {
            const structuredData = await parseResumeToJSON(text);
            const calculatedScore = structuredData.skills?.length ? Math.min(95, 65 + structuredData.skills.length * 2) : 75;
            return {
                text: text,
                skills: structuredData.skills || [],
                score: calculatedScore,
                summary: structuredData.personalInfo?.jobTitle || "Resume Summary",
                resumeData: structuredData
            };
        } catch (aiErr) {
            console.warn("AI parsing fallback triggered:", aiErr.message);
            const fallbackData = extractFallbackResumeData(text);
            return {
                text: text,
                skills: fallbackData.skills || [],
                score: 70,
                summary: fallbackData.personalInfo?.name || "Parsed Resume",
                resumeData: fallbackData
            };
        }
    } catch (error) {
        console.error("AI Analysis Parse Error:", error);
        return {
            text: "Error reading resume file.",
            skills: [],
            score: 0,
            summary: "Error during file parsing.",
            resumeData: validateAndRepairSchema({}, "Error parsing original PDF content.")
        };
    }
};

const analyzeJobMatch = async (resumeData, jobDescription) => {
    initializeAI();

    const resumeText = JSON.stringify(resumeData);

    const prompt = `
You are an expert ATS optimizer and resume editor. Compare the candidate's resume data against the job description.
Do not hallucinate or invent any experience or credentials. Focus strictly on aligning existing text or highlighting matching/missing skills.

Provide a JSON object response with the following structure:
{
  "matchScore": 85, // Integer percentage from 0 to 100
  "keywords": {
    "matched": ["React", "Node.js", "REST APIs"], // Technical and domain skills found in both CV and JD
    "missing": ["TypeScript", "Docker", "GraphQL"] // Skills mentioned in JD but missing from CV
  },
  "categorizedKeywords": {
    "hardSkills": ["React", "Node.js", "TypeScript"],
    "toolsAndFrameworks": ["Docker", "Git", "Webpack"],
    "softSkills": ["Cross-functional Collaboration", "Agile"]
  },
  "suggestions": [
    {
      "type": "add_skill", // 'add_skill' or 'update_bullet'
      "targetSection": "skills", 
      "targetId": "",
      "currentText": "",
      "suggestedText": "TypeScript",
      "rationale": "Add TypeScript to your core skills list, as it is heavily emphasized in the job description."
    },
    {
      "type": "update_bullet",
      "targetSection": "experience",
      "targetId": "exp-1", 
      "currentText": "Developed website using React.",
      "suggestedText": "Developed responsive, high-performance web interfaces using React.js and REST APIs, improving user engagement and page load times.",
      "rationale": "Rewrite this bullet point to emphasize responsive UI and REST APIs, matching keywords from the job description."
    }
  ]
}

Important Instructions:
1. Ensure the "targetId" matches the actual "id" of the experience/project/education item where applicable.
2. Suggested changes must be grounded in the candidate's existing background without inventing fake roles.
3. Respond ONLY with a valid JSON string. Do not include markdown code block formatting.

Resume Data:
${resumeText}

Job Description:
${jobDescription}
`;

    const modelsToTry = ["gemini-3.6-flash", "gemini-3.5-flash"];
    let resultText = "";
    for (const modelName of modelsToTry) {
        for (let attempt = 1; attempt <= 2; attempt++) {
            try {
                const model = genAI.getGenerativeModel({ model: modelName });
                const response = await model.generateContent(prompt);
                resultText = response.response.text();
                if (resultText) break;
            } catch (e) {
                console.warn(`Job analysis model ${modelName} attempt ${attempt} warning: ${e.message}`);
                if (attempt < 2) {
                    await new Promise(res => setTimeout(res, 1000));
                }
            }
        }
        if (resultText) break;
    }

    let jsonStr = (resultText || "").trim();
    if (jsonStr.startsWith("```")) {
        jsonStr = jsonStr.replace(/^```(json)?/, "").replace(/```$/, "").trim();
    }

    try {
        return JSON.parse(jsonStr);
    } catch (err) {
        const match = jsonStr.match(/\{[\s\S]*\}/);
        if (match) {
            return JSON.parse(match[0]);
        }
        throw new Error("Failed to parse Job Match analysis response.");
    }
};

const generateImprovedText = async (text, context, mode = "general") => {
    initializeAI();

    let modeInstruction = "Rewrite the following resume sentence or bullet point to make it more impactful, metric-driven, and active.";
    if (mode === "star") {
        modeInstruction = "Rewrite using the STAR framework (Situation/Task, Action, Result). State what challenge was faced, what specific action was taken with technologies/methods, and what positive measurable outcome or result was achieved. Also provide a structured breakdown of each STAR component.";
    } else if (mode === "metrics") {
        modeInstruction = "Enhance the sentence to emphasize quantifiable impact, scope, performance metrics (e.g. % improvement, latency reduction, user scale), and concrete business or technical outcomes.";
    } else if (mode === "action_verbs") {
        modeInstruction = "Rewrite with compelling, executive-level action verbs (e.g., Architected, Spearheaded, Engineered, Orchestrated), keeping phrasing concise, punchy, and direct.";
    }

    const prompt = `
You are an expert professional resume writer and ATS specialist.
${modeInstruction}
Do not introduce fake metrics or fictional technologies if not hinted at; use realistic and professional phrasing.

Original Text:
"${text}"

Role / Context:
"${context || 'Resume Bullet Point'}"

Mode: "${mode}"

Respond ONLY with a JSON object:
{
  "improvedText": "The final refined bullet point or paragraph.",
  "starBreakdown": {
    "situationTask": "Context or challenge addressed...",
    "action": "Specific key actions and tools employed...",
    "result": "Quantifiable or qualitative outcome achieved..."
  },
  "powerVerbsUsed": ["Architected", "Optimized"]
}
`;

    const modelsToTry = ["gemini-3.6-flash", "gemini-3.5-flash"];
    let resultText = "";
    for (const modelName of modelsToTry) {
        for (let attempt = 1; attempt <= 2; attempt++) {
            try {
                const model = genAI.getGenerativeModel({ model: modelName });
                const response = await model.generateContent(prompt);
                resultText = response.response.text();
                if (resultText) break;
            } catch (e) {
                console.warn(`Text improvement model ${modelName} attempt ${attempt} warning: ${e.message}`);
                if (attempt < 2) {
                    await new Promise(res => setTimeout(res, 1000));
                }
            }
        }
        if (resultText) break;
    }

    let cleanText = (resultText || "").trim();
    if (cleanText.startsWith("```")) {
        cleanText = cleanText.replace(/^```(json)?/, "").replace(/```$/, "").trim();
    }

    try {
        return JSON.parse(cleanText);
    } catch (err) {
        const match = cleanText.match(/\{[\s\S]*\}/);
        if (match) {
            return JSON.parse(match[0]);
        }
        return { 
            improvedText: text, 
            starBreakdown: { 
                situationTask: "Maintained baseline workflow", 
                action: text, 
                result: "Delivered assigned objectives" 
            } 
        };
    }
};

module.exports = {
    analyzeResume,
    parseResumeToJSON,
    analyzeJobMatch,
    generateImprovedText
};
