const Resume = require('../models/Resume');
const { analyzeResume, parseResumeToJSON } = require('../services/aiService');
const fs = require('fs');

// Upload and Parse Resume
exports.uploadResume = async (req, res, next) => {
    if (!req.file) {
        return res.status(400).json({ msg: 'No file uploaded' });
    }

    try {
        let text = '';
        let structuredData;

        const isDocx = req.file.originalname.endsWith('.docx') || req.file.mimetype.includes('officedocument');

        let calculatedScore = 75;
        if (isDocx) {
            const mammoth = require('mammoth');
            const docxResult = await mammoth.extractRawText({ path: req.file.path });
            text = docxResult.value;
            structuredData = await parseResumeToJSON(text);
            calculatedScore = structuredData?.skills?.length ? Math.min(95, 65 + structuredData.skills.length * 2) : 75;
        } else {
            // PDF
            const analysisResults = await analyzeResume(req.file.path);
            text = analysisResults.text;
            structuredData = analysisResults.resumeData;
            calculatedScore = analysisResults.score || (structuredData?.skills?.length ? Math.min(95, 65 + structuredData.skills.length * 2) : 75);
        }

        // Create Resume Entry
        const newResume = new Resume({
            userId: req.user.id,
            title: req.file.originalname, // Default to filename
            description: structuredData.personalInfo?.jobTitle || "Resume Summary",
            category: 'General',
            fileUrl: `uploads/${req.file.filename}`,
            status: 'New',
            score: calculatedScore,
            skills: structuredData.skills || [],
            resumeData: structuredData,
            rawText: text
        });

        const resume = await newResume.save();
        res.json(resume);

    } catch (err) {
        console.error("Upload Error Stack:", err);

        // Clean up file if error
        if (req.file && req.file.path) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (unlinkErr) {
                console.error("Failed to unlink file:", unlinkErr);
            }
        }
        res.status(500).send('Server Error');
    }
};

// Get All Resumes (User specific)
exports.getResumes = async (req, res) => {
    try {
        const resumes = await Resume.find({ userId: req.user.id }).sort({ createdAt: -1 });
        res.json(resumes);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// Get Single Resume
exports.getResumeById = async (req, res) => {
    try {
        const resume = await Resume.findById(req.params.id);
        if (!resume) return res.status(404).json({ msg: 'Resume not found' });

        // Ensure user owns resume
        if (resume.userId.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        res.json(resume);
    } catch (err) {
        console.error(err.message);
        if (err.kind === 'ObjectId') return res.status(404).json({ msg: 'Resume not found' });
        res.status(500).send('Server Error');
    }
};

// Update Resume Status (legacy API endpoint, keeps compatibility)
exports.updateResumeStatus = async (req, res) => {
    const { status } = req.body;
    try {
        let resume = await Resume.findById(req.params.id);
        if (!resume) return res.status(404).json({ msg: 'Resume not found' });

        // Ensure user owns resume
        if (resume.userId !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        resume.status = status;
        await resume.save();

        res.json(resume);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// Update Resume Details (PUT /api/resume/:id)
exports.updateResume = async (req, res) => {
    try {
        let resume = await Resume.findById(req.params.id);
        if (!resume) return res.status(404).json({ msg: 'Resume not found' });

        // Ensure user owns resume
        if (resume.userId !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        const { title, resumeData, status } = req.body;
        if (title) resume.title = title;
        if (status) resume.status = status;
        if (resumeData) {
            resume.resumeData = resumeData;
            // Sync skills list
            if (resumeData.skills) {
                resume.skills = resumeData.skills;
            }
        }

        const updatedResume = await resume.save();
        res.json(updatedResume);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// Create Blank Resume from Scratch (POST /api/resume/scratch)
exports.createFromScratch = async (req, res) => {
    try {
        const defaultResumeData = {
            personalInfo: {
                name: "New Candidate",
                email: "",
                phone: "",
                location: "",
                linkedin: "",
                github: "",
                website: "",
                jobTitle: "Software Engineer"
            },
            summary: "Experienced professional with background in designing and building scalable systems.",
            skills: ["JavaScript", "HTML", "CSS"],
            experience: [
                {
                    id: "exp-1",
                    company: "Target Company",
                    position: "Software Developer",
                    startDate: "2025-01",
                    endDate: "Present",
                    description: "Developed and maintained full-stack web applications.\nCollaborated with cross-functional teams."
                }
            ],
            projects: [
                {
                    id: "proj-1",
                    name: "Portfolio Website",
                    description: "Built responsive portfolio showcasing technical skills and previous projects.",
                    technologies: ["React", "CSS"],
                    link: ""
                }
            ],
            education: [
                {
                    id: "edu-1",
                    school: "Tech University",
                    degree: "Bachelor of Science",
                    fieldOfStudy: "Computer Science",
                    startDate: "2020",
                    endDate: "2024",
                    description: ""
                }
            ],
            certifications: [],
            achievements: [],
            sectionsOrder: ["personalInfo", "summary", "skills", "experience", "projects", "education", "certifications", "achievements"],
            formatting: {
                fontFamily: "Arial",
                fontSize: "11pt",
                lineSpacing: "1.15",
                margins: "0.75in",
                sectionSpacing: "12px",
                primaryColor: "#333333",
                textColor: "#1f2937"
            }
        };

        const newResume = new Resume({
            userId: req.user.id,
            title: "Untitled Resume",
            description: "Created from scratch",
            category: "General",
            fileUrl: "",
            status: "New",
            score: 50,
            skills: defaultResumeData.skills,
            resumeData: defaultResumeData,
            rawText: "Created from scratch"
        });

        const resume = await newResume.save();
        res.json(resume);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// Analyze Resume against Job Description (POST /api/resume/:id/analyze-job)
exports.analyzeJobDescription = async (req, res) => {
    try {
        let resume = await Resume.findById(req.params.id);
        if (!resume) return res.status(404).json({ msg: 'Resume not found' });

        // Ensure user owns resume
        if (resume.userId !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        const { jobDescription } = req.body;
        if (!jobDescription) {
            return res.status(400).json({ msg: 'Job description is required' });
        }

        const { analyzeJobMatch } = require('../services/aiService');
        const analysis = await analyzeJobMatch(resume.resumeData, jobDescription);

        resume.jobDescription = jobDescription;
        resume.jobAnalysis = analysis;
        resume.score = analysis.matchScore; // Sync overall score

        await resume.save();
        res.json(analysis);
    } catch (err) {
        console.error("Job analysis error details:", err);
        res.status(500).send('Server Error during job optimization');
    }
};

// Rewrite/Improve Single Bullet Point Text (POST /api/resume/improve-text)
exports.improveText = async (req, res) => {
    try {
        const { text, context, mode } = req.body;
        if (!text) {
            return res.status(400).json({ msg: 'Text is required' });
        }

        const { generateImprovedText } = require('../services/aiService');
        const improvement = await generateImprovedText(text, context || "Resume bullet point", mode || "general");

        res.json(improvement);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error during text optimization');
    }
};

// Delete Resume
exports.deleteResume = async (req, res) => {
    try {
        const resume = await Resume.findById(req.params.id);

        if (!resume) {
            return res.status(404).json({ msg: 'Resume not found' });
        }

        // Ensure user owns resume
        if (resume.userId !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        // Delete file from filesystem
        const filePath = resume.fileUrl; // This is 'uploads/filename'
        if (filePath) {
            fs.unlink(filePath, (err) => {
                if (err) console.error("Failed to delete file:", err);
            });
        }

        await Resume.findByIdAndDelete(req.params.id);

        res.json({ msg: 'Resume removed' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};
