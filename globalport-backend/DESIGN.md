# GlobalPort backend design

## Shape

    React app  --HTTPS, JSON, JWT-->  Spring Boot API  --JPA/Hibernate-->  PostgreSQL
                                        |-- Caffeine (public job list, rate limits)
                                        '-- Gemini API (chat assistant)

## Roles
| Role | Can do |
|---|---|
| Guest | See jobs and the announcement, register, sign in |
| Candidate | Profile, files, apply, withdraw, see status and interviews, pay |
| Recruiter | Ask for verification; after approval: post jobs (needs a plan), see applicants, set status and interviews |
| Admin (owner only) | Approve recruiters, suspend accounts, announcements, payments, activity |

The admin is created from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Registration cannot create an admin.

## Tables
| Table | Main columns |
|---|---|
| app_user | email (unique), password_hash, role, profile_json, verify_status, company, hr_id, plan, plan_until |
| job | recruiter_id, title, company, details_json, created_at |
| application | candidate_id, job_key (unique together), status, auto_shortlisted, interview_date/time/type/link/confirmed |
| stored_file | owner_id, name, content_type, data |
| payment | user_id, plan, amount, method |
| audit_log, setting | activity and announcement |

## Application flow

    apply --(resume and score >= 60)--> shortlisted --> interview --> offer
      |                                                    |
      '--> applied --(recruiter)--> shortlisted            '--> rejected (possible from any earlier stage)

## API
| Method and path | Who |
|---|---|
| POST /api/auth/register, /api/auth/login | Anyone |
| GET /api/public | Anyone |
| GET /api/me, PUT /api/me/profile, /api/files | Signed in |
| GET /api/candidate/applications, POST and DELETE /{jobKey} | Candidate |
| POST /api/recruiter/verification, /api/recruiter/jobs; GET /api/recruiter/dashboard | Recruiter |
| PUT /api/recruiter/applications/{id} | Approved recruiter, own jobs only |
| DELETE /api/jobs/{key} | Owner of the job, or admin |
| /api/admin/** | Admin |
| POST /api/payments/checkout, GET /api/payments | Signed in |
| POST /api/assistant | Signed in |

## Not done yet
Email verification, password reset, Flyway migrations, Razorpay, paging for the job list,
files moved out of the database into object storage, Docker image for hosting.
