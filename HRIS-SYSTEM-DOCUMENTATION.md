# Chef Lee HRIS – System Documentation

**HR and Administrative Management System for Chef Lee Korean Restaurant**

A centralized web-based system for HR personnel and authorized administrators to manage employee records, attendance, schedules, leave, payroll, recruitment, and administrative operations.

## System Overview

| | |
|---|---|
| **Purpose** | Centralized recordkeeping and monitoring of all HR and administrative operations |
| **Users** | HR personnel and authorized administrators only |
| **Employees** | No system accounts or direct access — all requests are communicated to HR/Admin and encoded manually |
| **Front end** | React + Vite web app (responsive, light/dark theme) |
| **Back end** | Laravel (PHP) REST API — currently backs Employee Directory, Birthdays, Leave, and Employment Documents |
| **Biometric integration** | Time-clock punches via server API, file import (.dat/.csv/.txt), or manual entry |

---

## Dashboard

- **HR Dashboard** – Overview of employee records, attendance, schedules, payroll, pending requests, and important reminders.
- **Pending Actions** – Applications, documents, and tasks requiring HR attention.
- **Notifications & Reminders** – Upcoming deadlines, employee birthdays, and document expiration alerts.
- Today's attendance snapshot (present / absent / late / on leave / no time-out), pending request counts, upcoming birthdays & anniversaries, weekly attendance chart, attendance-by-department chart, and employee records completion stats. All cards link directly to the relevant module.

---

## 1. Employee Management

- **Employee Directory** – Complete employee profiles: name, employee/biometric ID, position, department, branch, date hired, status (Active / Trainee / Separated), birth date, contact, and emergency contact. Supports add/edit/delete, CSV import/export, sorting, and department grouping.
- **Employee Records** – Personal information, job positions, departments, and employment status.
- **Document Checklist** – 16-document tracking matrix per employee (SSS, PhilHealth, Pag-IBIG, TIN, NBI/police clearance, barangay clearance, 2x2, PDS, resume, birth certificate, COE, diploma, certificates, evaluation, memo, med cert). Click to mark documents as received; shows x/16 completion per employee.
- **Employment Documents** – Requirements tracking with expiry/due dates and statuses (Submitted, Pending, Incomplete, Expired).
- **Document Monitoring** – Identifies incomplete, pending, and expired documents.
- **Employee Birthdays** – Birthday calendar (12-month poster view + list view) with countdowns; department and position are pulled automatically from the directory.

## 2. Attendance Management

- **Daily Attendance Monitoring** – Present, absent, late, undertime, on leave, rest day, and incomplete statuses.
- **Daily Time Records (DTR)** – Per-employee daily time-in/time-out, overtime, lateness, and undertime. Handles split and straight shifts, unpaid breaks, grace periods, and the 4:00 AM workday cutoff. Up to 93 days per query; CSV export.
- **Punch Logs** – Raw biometric punch history: searchable, filterable, manual punch entry, file import, CSV export.
- **Biometric ID Management** – Assigns scanner user IDs to employees; detects duplicate and unknown IDs in logs.
- **Attendance Correction** – Manual punch entry to fix missing or incorrect records.
- **Employee Schedules** – Individual working hours and shift assignments (per-employee overrides of the company default).
- **Biometric Devices & Synchronization** – Device connection settings, server API sync, auto-sync interval, and file import.

## 3. Schedule Management

- **Work Schedules** – Day-by-day roster grids for Commissary, LKG, FOH, and Kitchen teams.
- **Schedule Assignment** – Employees assigned to departments, shifts, and working hours.
- **Shift Swap Requests** – Requests communicated by employees are encoded by HR; approved swaps update the schedule. Swap rules enforced: same-week only, equal headcount per day, same-team only, past days locked. Every swap is logged with Undo.
- **Schedule Change Requests** – Encoded and monitored employee requests for schedule adjustments.
- **Rest Day Management** – Weekly day-off board showing who is off each day.
- **Schedule History** – Records of previous and updated schedules (swap log with undo).

## 4. Leave Management

- **Leave Application Encoding** – HR/Admin manually records leave requests communicated by employees (verbally, chat, or written).
- **Leave Approval** – Reviews, approves, or rejects leave applications.
- **Leave Balance Monitoring** – Tracks available employee leave credits.
- **Leave History** – Records of previous leave applications and decisions.
- **Leave Calendar / Integration** – Approved leaves automatically mark employees "On leave" in attendance and payroll.

## 5. Payroll Management

*(Restricted to Admin by default)*

- **Salary Information** – Employee salary rates (daily or monthly) and effective dates.
- **Payroll Processing** – Computes salaries from attendance: only complete days count; late/undertime are proportionally deducted. Supports 1st–15th, 16th–end, or whole-month periods. CSV export.
- **Overtime Computation** – OT hours × hourly rate (daily salary ÷ hours/day) × premium %.
- **Late and Undertime Deductions** – Automatic deductions from attendance records.
- **Other Deductions** – Loans, advances, and authorized deductions recorded via adjustments.
- **Payroll Adjustments** – Additional earnings/deductions with notes.
- **Payslip Generation** – Printable payslip per employee per period.
- **Payroll History** – Previous payroll records retained per period.
- *Note: SSS, PhilHealth, Pag-IBIG, withholding tax, holiday pay, and 13th month are not computed — handled via adjustments.*

## 6. Recruitment Management

- **Job Vacancies** – Available positions and hiring requirements.
- **Applicant Records** – Applicant profiles and submitted documents.
- **Interview Records** – Interview schedules, results, and assessments.
- **Hiring Status** – Tracks applicants from application and screening to hiring (pipeline: screening → interview → assessment → offer → accepted/rejected).
- **Employee Onboarding** – Newly hired employees and their required documents.

## 7. Employee Performance & Records

- **Performance Evaluation** – Employee performance assessments and documents.
- **Memo Management** – Company memoranda and notices.
- **Employee Request Records** – Requests communicated to HR (leave, schedule changes, shift swaps), tracked from encoding to decision.
- **Employment History** – Position changes, promotions, and employment updates.
- **Separation Management** – Resignations, terminations, and clearance documents.

## 8. Administrative Management

- **Company Forms & Documents** – Digital file library (Word, Excel, PDF) organized by folder, with built-in preview.
- **Meeting Minutes** – Meeting discussions and decisions.
- **Suppliers & Purchasing** – Supplier information and purchase records.
- **Department Checklists** – Departmental responsibilities and compliance.
- **Maintenance & Equipment** – Equipment tracking and maintenance schedules.
- **Bills & Payments** – Bills, payment schedules, and due dates with alerts.

## 9. Communication & Notifications

- **Company Announcements** – Internal company announcements.
- **Notification Center** – Centralized reminders:
  - Pending requests awaiting HR review
  - Document expiration alerts (incomplete, missing, expired)
  - Low stock alerts
  - Birthday reminders
  - Schedule change reminders
  - Missing biometric punches and unrecognized IDs

## 10. Reports & Analytics

- **Employee Reports** – Profiles, employment records, department listings.
- **Attendance Reports** – Daily, weekly, and monthly attendance summaries.
- **DTR Reports** – Employee time records.
- **Leave Reports** – Leave applications, usage, and balances.
- **Payroll Reports** – Payroll summaries, deductions, and compensation records.
- **Department & Branch Reports** – Employee and operational data by department and branch.
- **Document Compliance Reports** – Submitted, missing, and expired requirements.
- **HR Analytics** – Charts: employees by department, branch, status, records per module.
- **CSV Export & Printing** – Export and print any report or record set.

## 11. System Administration

- **Access Control** – Confidential employee and payroll information restricted to authorized users; Admin has full access.
- **Audit Logs** – Tracks user activities, record changes, logins, syncs, and system transactions.
- **System Settings** – Company information, branches, theme, and preferences.

---

## System Access & Request Process

### HRIS Users
HR personnel and authorized administrators only.

### Employees
Employees do **not** have individual system accounts or direct access to the HRIS.

### Employee Request Procedure
1. Employee approaches HR or the authorized administrator to communicate a request.
2. HR/Admin manually encodes the request into the HRIS (verbal, chat, or written).
3. HR reviews the request and obtains the necessary approval.
4. HR/Admin updates the request status and records the decision.
5. If approved, HR/Admin updates the employee's schedule, leave record, or other applicable information.

### Request Encoding & Monitoring
Instead of an employee self-service portal, the system provides **HR Request Encoding and Monitoring**: HR records requests received verbally, through chat, or through written forms, then monitors whether each is pending, approved, or rejected.

All employee-related transactions — leave applications, shift swaps, schedule changes, and attendance corrections — are encoded and managed by HR/Admin. The system serves as the centralized recordkeeping and monitoring platform for HR operations.

---

## Technical Notes

- **Workday cutoff**: punches before 4:00 AM count toward the previous work day (handles night shifts).
- **Double-scan protection**: punches within 1 minute of each other are ignored.
- **Grace period**: configurable minutes before an arrival counts as late (default 10).
- **Shift types**: split shifts (morning/afternoon with break) and straight shifts supported; unpaid break auto-deducted on straight shifts over 5 hours.
- **Punch ordering**: split shift = morning in/out → afternoon in/out → OT in/out; shortcuts handle 2-punch days.
- **Demo mode**: simulated biometric punches available for training/exploration without hardware.
- **Data storage**: Employee Directory, Birthdays, Leave applications/balances, and Employment Documents are database-backed; other modules currently store data in the browser and are planned for migration to the Laravel API.
