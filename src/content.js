// All the words on the site live here. Edit this file to update the portfolio.

export const person = {
  name: 'Mahesh Kumar Pallagani',
  first: 'Mahesh',
  role: ['Workfront,', 'Fusion & web', 'developer'],
  lead: 'Software engineer at Deloitte, with almost 3 years across Adobe Workfront, Workfront Fusion and the MERN stack.',
  email: 'maheshjob1234@gmail.com',
  phone: '+91 70320 16215',
  linkedin: 'https://www.linkedin.com/in/mahesh225/',
  github: 'https://github.com/mahesh225143',
  // Both links open the same Google Drive file. Replace the file in Drive to update the CV.
  cvDownload: 'https://drive.google.com/uc?export=download&id=1s7xoUE3vVZTFEaMQWYmgMyvbf2YqCXfE',
  cvView: 'https://drive.google.com/file/d/1s7xoUE3vVZTFEaMQWYmgMyvbf2YqCXfE/view?usp=sharing',
}

// Every tool here is one I have worked with: name, logo file in public/icons, what I used it for, and a
// shorter name for its glass tile when the full one is long.
export const toolsIntro = 'I have worked with all of these. Pick one up to see what I used it for. I have also tested integrations with MuleSoft.'

export const toolGroups = [
  {
    id: 'automation',
    title: 'Automation',
    tools: [
      ['Adobe Workfront', 'adobe-icon', 'Request queues, project templates, custom forms, routing rules, approval workflows, reports and dashboards.', 'Workfront'],
      ['Workfront Fusion', 'fusion', 'Scenarios with triggers, webhooks, routers, filters, aggregators, custom modules and error handling.', 'Fusion'],
    ],
  },
  {
    id: 'integrations',
    title: 'Integrations',
    tools: [
      ['Salesforce', 'salesforce', 'Projects created, changed or deleted in Workfront stay in step in Salesforce.'],
      ['Webhooks', 'webhooks', 'They start a Fusion scenario as soon as something changes.'],
      ['Postman', 'postman-icon', 'For trying out and testing REST APIs.'],
      ['OAuth 2.0', 'oauth', 'For secure access between connected systems.'],
      ['JSON', 'json', 'I map and transform JSON and XML between systems.'],
      ['Dialogflow CX', 'dialogflow', 'Flows, intents, entities and webhooks, built at Summer Solutions.', 'Dialogflow'],
    ],
  },
  {
    id: 'web',
    title: 'Web apps',
    tools: [
      ['React', 'react', 'The front end of my e-commerce and task manager apps.'],
      ['Redux', 'redux', 'Part of my e-commerce app.'],
      ['Node.js', 'nodejs-icon', 'The server side of both web apps.'],
      ['Express', 'express', 'Secure REST APIs with JWT sign-in.'],
      ['MongoDB', 'mongodb-icon', 'The database behind both web apps.'],
      ['MySQL', 'mysql-icon', 'For relational data.'],
      ['Material UI', 'material-ui', 'Ready-made React components.'],
      ['Bootstrap', 'bootstrap', 'Responsive page layouts.'],
      ['HTML5', 'html-5', 'Responsive pages at Summer Solutions.'],
      ['CSS3', 'css', 'Responsive pages at Summer Solutions.'],
    ],
  },
  {
    id: 'everyday',
    title: 'Languages and team tools',
    tools: [
      ['JavaScript', 'javascript', 'Web apps, and custom scripts that transform data between systems.'],
      ['Java', 'java', 'One of the three languages I write.'],
      ['Python', 'python', 'One of the three languages I write.'],
      ['Git', 'git-icon', 'Version control for everything I build.'],
      ['GitHub', 'github-icon', 'My project code is here. The link is in the contact section.'],
      ['Docker', 'docker-icon', 'For packaging and running apps.'],
      ['Jira', 'jira', 'For tracking work with the team.'],
      ['Confluence', 'confluence', 'For sharing documentation with the team.'],
    ],
  },
]

// `line` is the short promise under the title. `steps` is how it works, in order. `tools` lists names from toolGroups.
// `flow` is what the 3D shows: each system's logo and a short label. Where they stand is set in src/scene/sets.js.
export const projects = [
  {
    id: 'acknowledgements',
    title: 'Request acknowledgements',
    line: 'Every sender hears back.',
    text: 'When a new request or ticket lands in Workfront, the person who sent it hears back automatically. Nobody has to type a reply.',
    steps: [
      'A request or ticket arrives in Workfront',
      'A Fusion scenario picks it up',
      'The sender gets a reply',
    ],
    flow: [['adobe-icon', 'New request'], ['fusion', 'Picks it up'], ['ui-reply', 'Reply sent']],
    tools: ['Adobe Workfront', 'Workfront Fusion'],
    at: 'Deloitte',
  },
  {
    id: 'wbs',
    title: 'WBS code automation',
    line: 'Codes open and close on their own.',
    text: 'Fusion scenarios handle WBS codes for activation workflows and close them, following the business requirements set for each step.',
    steps: [
      'An activation workflow starts in Workfront',
      'Fusion handles its WBS code',
      'The code is closed at the end',
    ],
    flow: [['adobe-icon', 'Activation starts'], ['fusion', 'Handles the code'], ['ui-done', 'Code closed']],
    tools: ['Adobe Workfront', 'Workfront Fusion'],
    at: 'Deloitte',
  },
  {
    id: 'salesforce',
    title: 'Workfront to Salesforce sync',
    line: 'Two systems, one set of facts.',
    text: 'New project data in Workfront flows into Salesforce. When the project changes later, Salesforce changes with it.',
    steps: [
      'A project is created, changed or deleted',
      'Fusion maps the data',
      'Salesforce is updated to match',
    ],
    flow: [['adobe-icon', 'Project changes'], ['fusion', 'Maps the data'], ['salesforce', 'Record matches']],
    tools: ['Workfront Fusion', 'Salesforce'],
    at: 'Deloitte',
  },
  {
    id: 'integration',
    title: 'CRM and DAM integration',
    line: 'One update, everywhere.',
    text: 'A bridge between Workfront and the CRM and DAM platforms, so project status and asset records match everywhere.',
    steps: [
      'Project status changes in Workfront',
      'A webhook starts the Fusion scenario',
      'CRM and DAM records are updated',
    ],
    flow: [['adobe-icon', 'Status changes'], ['webhooks', 'Webhook fires'], ['fusion', 'Updates both'], ['ui-people', 'CRM'], ['ui-assets', 'DAM']],
    tools: ['Workfront Fusion', 'Webhooks', 'JavaScript'],
    at: 'Summer Solutions',
  },
  {
    id: 'shop',
    title: 'E-commerce web app',
    line: 'From cart to payment.',
    text: 'An online shop with a working cart, an admin dashboard and Razorpay payments.',
    steps: [
      'Shoppers browse and fill the cart',
      'The server handles the order',
      'Razorpay takes the payment',
    ],
    flow: [['react', 'Shop'], ['redux', 'Cart'], ['express', 'API'], ['nodejs-icon', 'Server'], ['mongodb-icon', 'Database'], ['ui-payment', 'Razorpay']],
    tools: ['React', 'Redux', 'Node.js', 'Express', 'MongoDB'],
  },
  {
    id: 'tasks',
    title: 'Task manager app',
    line: 'Work that stays in view.',
    text: 'A full-stack tool for managing tasks, with secure sign-in and updates that appear in real time.',
    steps: [
      'A user signs in with JWT',
      'They add and update tasks',
      'Changes appear in real time',
    ],
    flow: [['react', 'Task board'], ['express', 'API'], ['nodejs-icon', 'Server'], ['mongodb-icon', 'Database']],
    tools: ['React', 'Node.js', 'Express', 'MongoDB'],
  },
]

// Words between stars are set in italics.
export const about = [
  'I started out building full-stack web apps with the MERN stack. Today I *automate work* at Deloitte with Adobe Workfront and Fusion, with almost 3 years of experience across both.',
  'I like turning a complicated requirement into something simple to use, and I keep learning as the tools change.',
]
export const facts = [
  ['Deloitte', 'Software Engineer Analyst, since March 2026'],
  ['Almost 3 years', 'of experience, across Workfront, Fusion and MERN'],
  ['8.85 CGPA', 'in B.Tech, Computer Science and Engineering'],
  ['Hyderabad', 'is where I am based'],
]
export const promise = 'Work people used to do by hand, *now runs itself*.'
// Number, sign after it, and what it counts. Every one is in the CV or on this page.
export const numbers = [
  [26, '', 'tools I have worked with'],
  [6, '', 'projects: four automations and two web apps'],
  [5, '', 'certifications, from Adobe, Salesforce and Google Cloud'],
  [30, '%', 'better frontend performance at Summer Solutions'],
]

export const jobs = [
  {
    company: 'Deloitte',
    title: 'Software Engineer Analyst',
    dates: 'March 2026 to present',
    span: [2026.2, 2027],
    place: 'Hyderabad, hybrid',
    groups: [
      {
        points: [
          'Contributed to the Market Offering Framework, Workfront license alignment, AI usage survey, G&P and BMC projects.',
          'Rolled out business structure updates across custom forms and calculations, with remapping files to bring existing records into line.',
          'Joined integration discussions and testing with MuleSoft, found issues and validated the fixes.',
          'Ran end-to-end tests across forms, calculations and reporting.',
          'Trained users, gave ongoing support and resolved high-impact issues with stakeholders.',
        ],
      },
    ],
  },
  {
    company: 'Summer Solutions',
    title: 'Software Engineer',
    dates: 'May 2024 to February 2026',
    span: [2024.35, 2026.15],
    place: 'Tadepalligudem',
    groups: [
      {
        name: 'Workfront and Fusion',
        points: [
          'Set up request intake, process routing, custom forms and approval workflows in Workfront.',
          'Built Fusion scenarios with REST APIs, webhooks, custom modules, filters, routers and aggregators.',
          'Wrote custom JavaScript to transform data between systems.',
        ],
      },
      {
        name: 'Web development',
        points: [
          'Built and maintained responsive web apps with MongoDB, Express, React and Node.js.',
          'Improved frontend performance by 30% with lazy loading and code splitting.',
          'Built secure REST APIs with JWT, and integrated payment gateways and email notifications.',
          'Worked on Dialogflow CX flows, intents, entities and webhooks.',
        ],
      },
    ],
  },
]

export const certificates = [
  ['Adobe Workfront Core Developer', 'Adobe', 'adobe-icon'],
  ['Adobe Workfront Fusion Developer', 'Adobe', 'adobe-icon'],
  ['Agentforce Specialist', 'Salesforce', 'salesforce'],
  ['AI Associate', 'Salesforce', 'salesforce'],
  ['Cloud Digital Leader', 'Google Cloud', 'google-cloud'],
]

export const education = [
  ['B.Tech, Computer Science and Engineering', 'Bharath University, Chennai', '2018 to 2022, CGPA 8.85', [2018, 2022]],
  ['Intermediate, MPC', 'Narayana Junior College, Hyderabad', '2016 to 2018', [2016, 2018]],
]
