export const portfolioData = {
    personalInfo: {
        name: "Mahesh Kumar Pallagani",
        role: "Software Engineer",
        tagline: "Building Digital Experiences that Matter.",
        bio: "I'm Mahesh, a passionate Software Engineer specializing in the MERN stack. With a strong foundation in building scalable APIs and responsive web applications, I transform complex requirements into seamless digital solutions. Currently driving performance improvements and feature development at Summer Solutions.",
        email: "maheshjob1234@gmail.com",
        phone: "7032016215",
        location: "Sathupally, Khammam, INDIA",
        social: {
            linkedin: "https://www.linkedin.com/in/mahesh225/",
            github: "https://github.com/mahesh225143"
        }
    },
    skills: [
        { name: "React.js", category: "Frontend" },
        { name: "Node.js", category: "Backend" },
        { name: "Express.js", category: "Backend" },
        { name: "MongoDB", category: "Backend" },
        { name: "Redux", category: "Frontend" },
        { name: "JavaScript", category: "Language" },
        { name: "Java", category: "Language" },
        { name: "MySQL", category: "Backend" },
        { name: "HTML5/CSS3", category: "Frontend" },
        { name: "Material UI", category: "Frontend" },
        { name: "Bootstrap", category: "Frontend" },
        { name: "Git/GitHub", category: "Tools" },
        { name: "Docker", category: "Tools" },
        { name: "REST APIs", category: "Backend" },
        { name: "Postman", category: "Tools" }
    ],
    experience: [
        {
            id: 1,
            company: "Summer Solutions",
            role: "Software Developer",
            period: "May 2024 - Present",
            description: "Building and maintaining responsive web applications using the MERN stack.",
            achievements: [
                "Improved frontend performance by 30% through lazy loading and code splitting.",
                "Developed secure REST APIs connected to MongoDB for seamless CRUD operations.",
                "Integrated third-party APIs (payment gateways, email notifications) and implemented JWT authentication.",
                "Collaborated in an Agile team using Git and Jira."
            ]
        }
    ],
    projects: [
        {
            id: 1,
            title: "Task Manager App",
            description: "A full-stack task management tool with user authentication and real-time updates.",
            tech: ["React", "Node.js", "Express", "MongoDB", "JWT"],
            features: [
                "User authentication with JWT",
                "Real-time task updates",
                "Pagination and sorting"
            ],
            link: "#" // Placeholder as no link was in resume
        },
        {
            id: 2,
            title: "E-Commerce Web App",
            description: "Functional shopping cart with admin dashboard and payment integration.",
            tech: ["React", "Redux", "Node.js", "Express", "MongoDB", "Razorpay"],
            features: [
                "Admin dashboard",
                "Razorpay payment integration",
                "Product search and filtering",
                "Role-based access control"
            ],
            link: "#"
        }
    ],
    education: [
        {
            id: 1,
            institution: "Bharath University",
            degree: "Bachelors Of Technology",
            period: "2018 - 2022",
            score: "CGPA: 8.85"
        },
        {
            id: 2,
            institution: "Narayana Junior College",
            degree: "Secondary High School",
            period: "2016 - 2018",
            score: "CGPA: 9.5"
        }
    ],
    certifications: [
        "Google Cloud Digital Leader"
    ]
};
