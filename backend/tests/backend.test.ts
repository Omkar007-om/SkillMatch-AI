import request from 'supertest';
import { app } from '../src/server';
import { User } from '../src/models/User';
import { Job } from '../src/models/Job';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env';

// Mock Mongoose models so tests run fast and reliably in all environments (including when local MongoDB daemon isn't running)
jest.mock('../src/models/User');
jest.mock('../src/models/Job');
jest.mock('../src/models/Resume');
jest.mock('../src/models/SavedJob');
jest.mock('../src/models/Application');

describe('SkillMatch AI — Backend API Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/health', () => {
    it('should return 200 OK and service status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.service).toContain('SkillMatch AI');
    });
  });

  describe('Authentication Endpoints', () => {
    it('POST /api/auth/register — should reject short password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'John Doe',
        email: 'john@example.com',
        password: '123', // < 6 chars
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });

    it('POST /api/auth/register — should reject invalid email', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'John Doe',
        email: 'not-an-email',
        password: 'validPassword123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });

    it('POST /api/auth/login — should return 401 when user is not found', async () => {
      (User.findOne as jest.Mock).mockResolvedValue(null);

      const res = await request(app).post('/api/auth/login').send({
        email: 'nonexistent@example.com',
        password: 'anyPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password.');
    });

    it('POST /api/auth/login — should return 401 on incorrect password', async () => {
      const mockUser = {
        _id: 'user123',
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'user',
        profile: {},
        comparePassword: jest.fn().mockResolvedValue(false),
      };
      (User.findOne as jest.Mock).mockResolvedValue(mockUser);

      const res = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'wrongPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password.');
    });

    it('GET /api/auth/me — should return 401 when no token is provided', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.error).toContain('Authentication required');
    });

    it('GET /api/auth/me — should return user profile with valid JWT', async () => {
      const validToken = jwt.sign(
        { userId: '507f1f77bcf86cd799439011', role: 'user' },
        env.JWT_SECRET
      );

      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'user',
        profile: { headline: 'Software Developer' },
      };

      (User.findById as jest.Mock).mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`);

      expect(res.status).toBe(200);
      expect(res.body.user.name).toBe('Jane Doe');
      expect(res.body.user.email).toBe('jane@example.com');
    });
  });

  describe('Job Listings Endpoints', () => {
    it('GET /api/jobs — should return paginated jobs list', async () => {
      const mockJobs = [
        {
          _id: 'job1',
          title: 'Full Stack Engineer',
          company: 'TechCorp',
          requiredSkills: ['React', 'Node.js'],
          isActive: true,
        },
      ];

      (Job.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              lean: jest.fn().mockResolvedValue(mockJobs),
            }),
          }),
        }),
      });
      (Job.countDocuments as jest.Mock).mockResolvedValue(1);

      const res = await request(app).get('/api/jobs');
      expect(res.status).toBe(200);
      expect(res.body.jobs).toHaveLength(1);
      expect(res.body.pagination.total).toBe(1);
    });

    it('POST /api/jobs — should forbid non-admin users from creating jobs', async () => {
      const regularUserToken = jwt.sign(
        { userId: '507f1f77bcf86cd799439011', role: 'user' },
        env.JWT_SECRET
      );

      (User.findById as jest.Mock).mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: '507f1f77bcf86cd799439011',
          role: 'user',
        }),
      });

      const res = await request(app)
        .post('/api/jobs')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          title: 'Backend Engineer',
          company: 'Acme',
          description: 'A description that meets length requirements.',
          requiredSkills: ['Node.js'],
          category: 'Software Developer',
        });

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('Administrator privileges required');
    });
  });

  describe('Error Handling and Undefined Routes', () => {
    it('should return 404 for undefined endpoints', async () => {
      const res = await request(app).get('/api/non-existent-endpoint');
      expect(res.status).toBe(404);
      expect(res.body.error).toContain('Route not found');
    });
  });
});
