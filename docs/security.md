# SkillMatch AI — Security, Privacy & Data Governance

## 1. Security Architecture Overview

SkillMatch AI is engineered with defense-in-depth principles across all application tiers, prioritizing candidate privacy, credential protection, and resilient file ingestion.

```mermaid
flowchart LR
    ClientReq[Incoming Client Request] --> RateLimiter[Rate Limiter (Express)]
    RateLimiter --> HelmetHeaders[Helmet Security Headers]
    HelmetHeaders --> CORSCheck[Configured Origin CORS]
    CORSCheck --> JWTAuth[JWT Authentication & RBAC]
    JWTAuth --> OwnershipGuard[Resource Ownership Guard]
    OwnershipGuard --> SecureUpload[Multer PDF Validator & UUID]
    SecureUpload --> LocalML[Local Offline ML Processing]
```

---

## 2. Authentication & Authorization

### 2.1 Password Hashing
- Candidate and administrator passwords are encrypted using `bcryptjs` with salt round factor $10$.
- Raw passwords are never logged, serialized, or stored in plaintext.

### 2.2 JWT Stateless Sessions
- Authentication issues JSON Web Tokens signed with HMAC-SHA256 (`HS256`).
- Expiration is set to a configurable duration (default: `7d`).
- Cryptographic secret (`JWT_SECRET`) is injected via environment variables; hardcoded fallbacks are blocked in production mode.

### 2.3 Strict Ownership Verification
Every endpoint modifying or querying candidate assets derives ownership directly from `req.user._id`:
```typescript
if (resume.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
  return res.status(403).json({ error: 'Access denied: You do not own this resume.' });
}
```
Client-supplied user IDs in query parameters or request bodies are strictly untrusted.

---

## 3. File Upload & Document Security

### 3.1 PDF Ingestion Protections
- **MIME & Extension Whitelisting**: Strictly restricts uploads to `application/pdf` and `.pdf` extensions. Executable files, scripts, and polyglot files are rejected before processing.
- **File Size Quota**: Enforces a strict 5 MB per-document ceiling via Multer streams.
- **Filename Randomization**: Uploaded files are immediately renamed using cryptographically random UUIDv4 identifiers (e.g. `9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.pdf`). This completely neutralizes path traversal attacks (`../../etc/passwd`) and filename collisions.
- **Storage Isolation**: Uploads are saved into an isolated `./uploads` directory outside the public web root. Documents are never exposed via static web servers.
- **Physical Document Purge**: When a candidate deletes a resume (`DELETE /api/resumes/:id`), the backend physically purges the underlying file from the filesystem.

---

## 4. Network & Runtime Hardening

### 4.1 Security Headers & CORS
- **Helmet**: Injects security headers including `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Cross-Origin-Resource-Policy`.
- **CORS Whitelist**: Cross-Origin requests are restricted to explicitly configured domains (`ALLOWED_ORIGINS`).

### 4.2 Rate Limiting & Denial of Service Defense
- **Global Throttling**: Standard endpoints allow up to 100 requests per 15-minute window per IP.
- **Authentication Protection**: `/api/auth/login` and `/api/auth/register` enforce stricter limits (30 requests per 15 minutes) to protect against credential stuffing and brute-force attacks.

---

## 5. Candidate Privacy & Offline ML Processing

- **No Third-Party AI Data Leaks**: Unlike cloud-hosted AI wrappers that transmit sensitive candidate documents to third-party proprietary APIs, SkillMatch AI executes all PDF parsing, skill extraction, classifier inference, and sentence-transformer embeddings **100% locally** on the host server.
- **Admin Visibility Controls**: Platform administrators can inspect aggregate hiring metrics (job distributions, application volumes), but have zero access to candidate resume text, phone numbers, or private profiles.
