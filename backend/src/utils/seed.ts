import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db';
import { User } from '../models/User';
import { Job } from '../models/Job';

const SEED_JOBS = [
  {
    title: 'Senior Full Stack Developer',
    company: 'Nexus Cloud Labs (Demo)',
    location: 'Remote',
    isRemote: true,
    category: 'Software Developer',
    experienceLevel: 'Senior',
    employmentType: 'Full-time',
    description:
      'We are looking for a Senior Full Stack Developer to build our next-generation cloud analytics platform. You will work with React, TypeScript, Node.js, and PostgreSQL to deliver high-performance user interfaces and resilient microservices.',
    requiredSkills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'REST APIs'],
    preferredSkills: ['Docker', 'AWS', 'Redis', 'Jest'],
    applicationUrl: 'https://example.com/jobs/nexus-fullstack',
    isActive: true,
  },
  {
    title: 'Frontend React Engineer',
    company: 'PixelCraft Digital (Demo)',
    location: 'San Francisco, CA (Hybrid)',
    isRemote: false,
    category: 'Software Developer',
    experienceLevel: 'Mid',
    employmentType: 'Full-time',
    description:
      'Join our product engineering team to build beautiful, responsive web applications using React, Next.js, and Tailwind CSS. Strong emphasis on component accessibility (WCAG), performance optimization, and clean state architecture with Redux Toolkit.',
    requiredSkills: ['React', 'JavaScript', 'Tailwind CSS', 'HTML5', 'CSS3'],
    preferredSkills: ['TypeScript', 'Next.js', 'Redux', 'Jest'],
    applicationUrl: 'https://example.com/jobs/pixelcraft-frontend',
    isActive: true,
  },
  {
    title: 'Backend Node.js & Distributed Systems Engineer',
    company: 'Apex Data Services (Demo)',
    location: 'Remote',
    isRemote: true,
    category: 'Software Developer',
    experienceLevel: 'Senior',
    employmentType: 'Full-time',
    description:
      'Architect and maintain high-throughput backend services powering real-time financial reporting. Expertise in Node.js, Express, MongoDB, and Redis caching is required. Familiarity with Docker and Kubernetes is a big plus.',
    requiredSkills: ['Node.js', 'Express.js', 'MongoDB', 'Redis', 'REST APIs'],
    preferredSkills: ['Docker', 'Kubernetes', 'TypeScript', 'CI/CD'],
    applicationUrl: 'https://example.com/jobs/apex-backend',
    isActive: true,
  },
  {
    title: 'Data Scientist — Predictive Analytics',
    company: 'InsightIQ Analytics (Demo)',
    location: 'New York, NY (Remote-First)',
    isRemote: true,
    category: 'Data Science',
    experienceLevel: 'Mid',
    employmentType: 'Full-time',
    description:
      'We are seeking a Data Scientist to build customer behavior models and recommendation engines. You will extract and transform large datasets using SQL and pandas, train supervised learning models using scikit-learn, and communicate insights to leadership.',
    requiredSkills: ['Python', 'SQL', 'pandas', 'NumPy', 'scikit-learn', 'Machine Learning'],
    preferredSkills: ['Docker', 'FastAPI', 'Deep Learning'],
    applicationUrl: 'https://example.com/jobs/insightiq-ds',
    isActive: true,
  },
  {
    title: 'Machine Learning & MLOps Engineer',
    company: 'Synapse AI Systems (Demo)',
    location: 'Remote',
    isRemote: true,
    category: 'Machine Learning',
    experienceLevel: 'Senior',
    employmentType: 'Full-time',
    description:
      'Synapse AI develops state-of-the-art NLP and document understanding solutions. As an ML Engineer, you will fine-tune transformer models with PyTorch and Hugging Face, build inference microservices with FastAPI, and deploy containerized workflows on AWS.',
    requiredSkills: ['Python', 'PyTorch', 'Transformers', 'FastAPI', 'Docker', 'Machine Learning'],
    preferredSkills: ['AWS', 'Kubernetes', 'CI/CD', 'scikit-learn'],
    applicationUrl: 'https://example.com/jobs/synapse-mle',
    isActive: true,
  },
  {
    title: 'Cloud DevOps & Platform Engineer',
    company: 'Vanguard Infrastructure (Demo)',
    location: 'Austin, TX (Remote)',
    isRemote: true,
    category: 'DevOps Engineer',
    experienceLevel: 'Mid',
    employmentType: 'Full-time',
    description:
      'Manage multi-region AWS cloud infrastructure using Terraform, Kubernetes, and Docker. Automate CI/CD release pipelines with GitHub Actions and maintain Prometheus monitoring and alerting.',
    requiredSkills: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'CI/CD', 'Linux'],
    preferredSkills: ['Python', 'Go', 'PostgreSQL'],
    applicationUrl: 'https://example.com/jobs/vanguard-devops',
    isActive: true,
  },
  {
    title: 'Database Administrator (PostgreSQL & MySQL)',
    company: 'DataVault Technologies (Demo)',
    location: 'Remote',
    isRemote: true,
    category: 'Database Administrator',
    experienceLevel: 'Senior',
    employmentType: 'Full-time',
    description:
      'Oversee high-availability database infrastructure across PostgreSQL and MySQL clusters. Responsible for query execution plan tuning, automated backups, replication, indexing strategies, and disaster recovery.',
    requiredSkills: ['PostgreSQL', 'MySQL', 'SQL', 'Linux'],
    preferredSkills: ['Docker', 'Python', 'AWS', 'Redis'],
    applicationUrl: 'https://example.com/jobs/datavault-dba',
    isActive: true,
  },
  {
    title: 'Junior Web Developer',
    company: 'Beacon Studio (Demo)',
    location: 'Remote',
    isRemote: true,
    category: 'Web Developer',
    experienceLevel: 'Entry',
    employmentType: 'Full-time',
    description:
      'Exciting opportunity for an entry-level web developer to build landing pages, interactive client portals, and web tools using React, HTML5, CSS3, and JavaScript.',
    requiredSkills: ['JavaScript', 'React', 'HTML5', 'CSS3', 'Git'],
    preferredSkills: ['Tailwind CSS', 'Node.js'],
    applicationUrl: 'https://example.com/jobs/beacon-junior',
    isActive: true,
  },
];

export async function ensureDemoSeeded(): Promise<void> {
  try {
    const existingJobsCount = await Job.countDocuments();
    const existingDemoUsers = await User.countDocuments({
      email: { $in: ['candidate@skillmatch.ai', 'admin@skillmatch.ai'] },
    });

    if (existingJobsCount > 0 && existingDemoUsers >= 2) {
      return;
    }

    const salt = await bcrypt.genSalt(10);

    let demoAdmin = await User.findOne({ email: 'admin@skillmatch.ai' });
    if (!demoAdmin) {
      const adminPasswordHash = await bcrypt.hash('Admin@123', salt);
      demoAdmin = await User.create({
        name: 'Platform Administrator',
        email: 'admin@skillmatch.ai',
        passwordHash: adminPasswordHash,
        role: 'admin',
        profile: {
          headline: 'SkillMatch AI System Admin',
          bio: 'Platform administration and talent intelligence.',
        },
      });
    }

    const existingCandidate = await User.findOne({ email: 'candidate@skillmatch.ai' });
    if (!existingCandidate) {
      const userPasswordHash = await bcrypt.hash('Candidate@123', salt);
      await User.create({
        name: 'Alex Mercer (Demo Candidate)',
        email: 'candidate@skillmatch.ai',
        passwordHash: userPasswordHash,
        role: 'user',
        profile: {
          headline: 'Full Stack Engineer & ML Enthusiast',
          bio: 'Passionate about React, Node.js, and applied machine learning.',
          targetRole: 'Full Stack Developer',
          location: 'San Francisco, CA',
        },
      });
    }

    if (existingJobsCount === 0) {
      const jobsWithAdmin = SEED_JOBS.map((j) => ({ ...j, createdBy: demoAdmin!._id }));
      const insertedJobs = await Job.insertMany(jobsWithAdmin);
      console.log(`[Seed] Auto-seeded ${insertedJobs.length} demo jobs and demo accounts.`);
    }
  } catch (error: any) {
    console.warn('[Seed Warning] Auto-seed failed:', error.message);
  }
}

export async function seedDatabase(): Promise<void> {
  const connected = await connectDB();
  if (!connected) {
    console.warn('[Seed Aborted] Could not connect to MongoDB. Ensure mongod is running.');
    return;
  }

  try {
    console.log('[Seed] Cleaning old demo seed records...');
    await Job.deleteMany({});
    await User.deleteMany({ email: { $in: ['candidate@skillmatch.ai', 'admin@skillmatch.ai'] } });

    console.log('[Seed] Creating demo users...');
    const salt = await bcrypt.genSalt(10);

    const userPasswordHash = await bcrypt.hash('Candidate@123', salt);
    const demoUser = await User.create({
      name: 'Alex Mercer (Demo Candidate)',
      email: 'candidate@skillmatch.ai',
      passwordHash: userPasswordHash,
      role: 'user',
      profile: {
        headline: 'Full Stack Engineer & ML Enthusiast',
        bio: 'Passionate about React, Node.js, and applied machine learning.',
        targetRole: 'Full Stack Developer',
        location: 'San Francisco, CA',
      },
    });

    const adminPasswordHash = await bcrypt.hash('Admin@123', salt);
    const demoAdmin = await User.create({
      name: 'Platform Administrator',
      email: 'admin@skillmatch.ai',
      passwordHash: adminPasswordHash,
      role: 'admin',
      profile: {
        headline: 'SkillMatch AI System Admin',
        bio: 'Platform administration and talent intelligence.',
      },
    });

    console.log(`[Seed] Created User: ${demoUser.email} (password: Candidate@123)`);
    console.log(`[Seed] Created Admin: ${demoAdmin.email} (password: Admin@123)`);

    console.log('[Seed] Creating demo job postings...');
    const jobsWithAdmin = SEED_JOBS.map((j) => ({ ...j, createdBy: demoAdmin._id }));
    const insertedJobs = await Job.insertMany(jobsWithAdmin);
    console.log(`[Seed] Inserted ${insertedJobs.length} demo jobs successfully!`);
  } catch (error: any) {
    console.error('[Seed Error]:', error.message);
  } finally {
    await disconnectDB();
    console.log('[Seed] Disconnected from database.');
  }
}

// Execute if run directly from CLI
if (require.main === module) {
  seedDatabase();
}
