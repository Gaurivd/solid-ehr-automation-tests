# Workflow Test Cases — Provider

**Generated:** 2026-03-09  
**Role:** Provider  
**Target Frontend:** frontend-portal/  
**Target Backend:** ehr-service/  
**Total Test Cases:** 70 (Critical: 24, High: 21, Medium: 21, Low: 4)  
**Workflow:** Login → Dashboard → Patient Registration → Patient List → Scheduling → Triage → Encounter (SOAP) → Diagnoses → Medications → Lab Orders → Referrals → Sign Encounter

---

## Workflow Steps

| Step # | Step Name | Page | Depends On | Level | UI/API |
|--------|-----------|------|-----------|-------|--------|
| 1 | Login | AuthLogin (Keycloak SSO) | None | 0 | UI |
| 2 | Dashboard | EHRMainPage | Login | 0 | UI |
| 3 | Patient Registration | PatientSignupForm | Dashboard | 2 | UI |
| 4 | Patient List | Patients/index | Patient | 2 | UI |
| 5 | Scheduling | scheduling/index + AppointmentDrawer | Patient + Provider + Location + AptType | 3 | UI |
| 6 | Triage (Vitals) | AddVitals | Checked-in Appointment | 4 | UI |
| 7 | Encounter (SOAP) | visit-notes/index | Appointment | 5 | UI |
| 8 | Diagnoses | Diagnosis/index | Encounter | 6 | UI |
| 9 | Medications / Prescriptions | Medication/index | Encounter | 6 | UI |
| 10 | Lab Orders | Labs/index | Encounter | 6 | UI |
| 11 | Referrals | Referral/index | Encounter + Patient | 6 | UI |
| 12 | Sign Encounter | EncounterSummary | Encounter + Diagnosis + CPT | 7 | UI |

---

## Step 1: Login

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-LOGIN-001 | Provider login via Keycloak SSO with valid credentials | Critical | Positive |
| TC-WF-PROV-LOGIN-002 | Provider login persists session via token refresh | High | Positive |
| TC-WF-PROV-LOGIN-003 | Login fails with invalid credentials | Critical | Negative |
| TC-WF-PROV-LOGIN-004 | Login with empty credentials shows validation errors | Medium | Negative |
| TC-WF-PROV-LOGIN-005 | Non-provider role cannot access EHR dashboard | Critical | RBAC |

### TC-WF-PROV-LOGIN-001: Provider login via Keycloak SSO with valid credentials

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Provider user exists in Keycloak
- **Dependencies:** None
- **Steps:**
  1. Navigate to app URL
  2. Keycloak login page loads
  3. Enter valid email and password
  4. Click Sign In
- **Expected Result:** User is authenticated, redirected to /ehr/dashboard. Access token stored in session.
- **Test Data:** Valid provider email/password from Keycloak
- **Automatable:** Yes

### TC-WF-PROV-LOGIN-002: Provider login persists session via token refresh

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Provider is logged in
- **Dependencies:** TC-WF-PROV-LOGIN-001
- **Steps:**
  1. Login successfully
  2. Wait for token near expiry
  3. Perform an action triggering API call
- **Expected Result:** Token is silently refreshed. User remains logged in without re-authentication.
- **Test Data:** Valid provider credentials
- **Automatable:** Yes

### TC-WF-PROV-LOGIN-003: Login fails with invalid credentials

- **Priority:** Critical
- **Category:** Negative
- **Preconditions:** Keycloak is accessible
- **Dependencies:** None
- **Steps:**
  1. Navigate to app URL
  2. Enter invalid email/password
  3. Click Sign In
- **Expected Result:** Error message displayed. User remains on login page. No token issued.
- **Test Data:** email: wrong@test.com, password: WrongPass123!
- **Automatable:** Yes

### TC-WF-PROV-LOGIN-004: Login with empty credentials shows validation errors

- **Priority:** Medium
- **Category:** Negative
- **Preconditions:** Keycloak is accessible
- **Dependencies:** None
- **Steps:**
  1. Navigate to app URL
  2. Leave email and password empty
  3. Click Sign In
- **Expected Result:** Keycloak validation errors displayed for required fields.
- **Test Data:** email: empty, password: empty
- **Automatable:** Yes

### TC-WF-PROV-LOGIN-005: Non-provider role cannot access EHR dashboard

- **Priority:** Critical
- **Category:** RBAC
- **Preconditions:** User exists with non-provider role (e.g., Patient)
- **Dependencies:** None
- **Steps:**
  1. Login with patient-role credentials
  2. Attempt to navigate to /ehr/dashboard
- **Expected Result:** Access denied or redirected to appropriate role-based dashboard. EHR module is not accessible.
- **Test Data:** Patient role credentials
- **Automatable:** Yes

---

## Step 2: Dashboard

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-DASH-001 | EHR Dashboard loads with correct sections for provider | High | Positive |
| TC-WF-PROV-DASH-002 | Dashboard shows pending tasks count for provider | High | Positive |
| TC-WF-PROV-DASH-003 | Dashboard Unsigned Encounters section shows encounters requiring signature | Critical | Positive |
| TC-WF-PROV-DASH-004 | Dashboard navigation to Patients list | Medium | Positive |

### TC-WF-PROV-DASH-001: EHR Dashboard loads with correct sections for provider

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Provider is logged in
- **Dependencies:** TC-WF-PROV-LOGIN-001
- **Steps:**
  1. Login as provider
  2. Verify dashboard loads
  3. Check for Tasks, Lab Results, eRx Requests, Unsigned Encounters sections
- **Expected Result:** Dashboard loads with all four sections visible: Tasks, Lab Results, eRx Requests, Unsigned Encounters.
- **Test Data:** N/A
- **Automatable:** Yes

### TC-WF-PROV-DASH-002: Dashboard shows pending tasks count for provider

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Provider is logged in, tasks exist
- **Dependencies:** TC-WF-PROV-LOGIN-001
- **Steps:**
  1. Navigate to dashboard
  2. Check Tasks section
  3. Verify task count and list
- **Expected Result:** Tasks section shows count of pending tasks. Task list displays task titles, due dates, and status.
- **Test Data:** Pre-seeded tasks via API
- **Automatable:** Yes

### TC-WF-PROV-DASH-003: Dashboard Unsigned Encounters section shows encounters requiring signature

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Provider has unsigned encounters
- **Dependencies:** TC-WF-PROV-LOGIN-001
- **Steps:**
  1. Navigate to dashboard
  2. Check Unsigned Encounters section
  3. Click on an unsigned encounter
- **Expected Result:** Unsigned encounters listed with patient name, date, note type. Clicking opens the encounter for review/signing.
- **Test Data:** Pre-seeded unsigned encounter via API
- **Automatable:** Yes

### TC-WF-PROV-DASH-004: Dashboard navigation to Patients list

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Provider is logged in
- **Dependencies:** TC-WF-PROV-LOGIN-001
- **Steps:**
  1. From dashboard, navigate to Patients section via sidebar
  2. Verify patients list loads
- **Expected Result:** Patient list page loads at /ehr/patients with search, filters, and patient table.
- **Test Data:** N/A
- **Automatable:** Yes

---

## Step 3: Patient Registration

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-PREG-001 | Register new patient with all required fields | Critical | Positive |
| TC-WF-PROV-PREG-002 | Register patient with dependent member | High | Positive |
| TC-WF-PROV-PREG-003 | Patient registration fails with missing required fields | High | Negative |
| TC-WF-PROV-PREG-004 | Patient registration rejects invalid email format | Medium | Negative |
| TC-WF-PROV-PREG-005 | Patient registration rejects future date of birth | Medium | Negative |
| TC-WF-PROV-PREG-006 | Patient registration rejects invalid phone number | Medium | Negative |
| TC-WF-PROV-PREG-007 | Patient registration with XSS payload in name fields | Critical | Security |
| TC-WF-PROV-PREG-008 | Patient registration with boundary value names (2 chars min, 64 chars max) | Low | Edge Case |

### TC-WF-PROV-PREG-001: Register new patient with all required fields

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Provider is logged in, on patient list page
- **Dependencies:** TC-WF-PROV-DASH-001
- **Steps:**
  1. Click "New Patient" button
  2. Fill First Name, Last Name, DOB, Sex, State, Phone Number
  3. Fill Address Line 1, City, State, Zip Code
  4. Submit registration form
- **Expected Result:** Patient created successfully. Success message displayed. Patient appears in patient list.
- **Test Data:** firstName: TestPatient, lastName: WF{timestamp}, dob: 1985-06-15, sex: Male, state: CA, phone: 5550200, address: 456 Patient Ave, city: Test City, zip: 90210
- **Automatable:** Yes

### TC-WF-PROV-PREG-002: Register patient with dependent member

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Provider is logged in
- **Dependencies:** TC-WF-PROV-DASH-001
- **Steps:**
  1. Click "New Patient"
  2. Fill primary member details
  3. Click "Add Dependent"
  4. Fill dependent First Name, Last Name, DOB, Sex, Relationship
  5. Check "Dependent address is same as primary member"
  6. Submit
- **Expected Result:** Primary patient and dependent created. Both appear in patient list. Dependent linked to primary.
- **Test Data:** Primary: John Doe, Dependent: Jane Doe, Relationship: Spouse
- **Automatable:** Yes

### TC-WF-PROV-PREG-003: Patient registration fails with missing required fields

- **Priority:** High
- **Category:** Negative
- **Preconditions:** Provider is logged in
- **Dependencies:** TC-WF-PROV-DASH-001
- **Steps:**
  1. Click "New Patient"
  2. Leave First Name empty
  3. Leave DOB empty
  4. Attempt to submit
- **Expected Result:** Validation errors shown: "First name is required.", "Date of birth is required." Form is not submitted.
- **Test Data:** firstName: empty, dob: empty
- **Automatable:** Yes

### TC-WF-PROV-PREG-004: Patient registration rejects invalid email format

- **Priority:** Medium
- **Category:** Negative
- **Preconditions:** Provider is logged in
- **Dependencies:** TC-WF-PROV-DASH-001
- **Steps:**
  1. Click "New Patient"
  2. Fill all required fields
  3. Enter invalid email: "not-an-email"
  4. Attempt to submit
- **Expected Result:** Validation error: "Please enter a valid email address." Form is not submitted.
- **Test Data:** email: not-an-email
- **Automatable:** Yes

### TC-WF-PROV-PREG-005: Patient registration rejects future date of birth

- **Priority:** Medium
- **Category:** Negative
- **Preconditions:** Provider is logged in
- **Dependencies:** TC-WF-PROV-DASH-001
- **Steps:**
  1. Click "New Patient"
  2. Fill all required fields
  3. Set DOB to a future date
  4. Attempt to submit
- **Expected Result:** Validation error: "Date cannot be in the future." Form is not submitted.
- **Test Data:** dob: 2030-01-01
- **Automatable:** Yes

### TC-WF-PROV-PREG-006: Patient registration rejects invalid phone number

- **Priority:** Medium
- **Category:** Negative
- **Preconditions:** Provider is logged in
- **Dependencies:** TC-WF-PROV-DASH-001
- **Steps:**
  1. Click "New Patient"
  2. Fill all required fields
  3. Enter phone: 123
  4. Attempt to submit
- **Expected Result:** Validation error: "Please enter a valid phone number." (must be 10 digits)
- **Test Data:** phone: 123
- **Automatable:** Yes

### TC-WF-PROV-PREG-007: Patient registration with XSS payload in name fields

- **Priority:** Critical
- **Category:** Security
- **Preconditions:** Provider is logged in
- **Dependencies:** TC-WF-PROV-DASH-001
- **Steps:**
  1. Click "New Patient"
  2. Enter firstName: <script>alert("xss")</script>
  3. Enter lastName: normal
  4. Fill other required fields
  5. Attempt to submit
- **Expected Result:** Validation error due to special characters or input is sanitized. XSS payload is never rendered as executable script.
- **Test Data:** firstName: <script>alert("xss")</script>
- **Automatable:** Yes

### TC-WF-PROV-PREG-008: Patient registration with boundary value names (2 chars min, 64 chars max)

- **Priority:** Low
- **Category:** Edge Case
- **Preconditions:** Provider is logged in
- **Dependencies:** TC-WF-PROV-DASH-001
- **Steps:**
  1. Click "New Patient"
  2. Enter firstName with exactly 2 characters
  3. Enter lastName with exactly 64 characters
  4. Fill other required fields
  5. Submit
- **Expected Result:** Patient created successfully with min/max length names.
- **Test Data:** firstName: Ab, lastName: A(x64)
- **Automatable:** Yes

---

## Step 4: Patient List

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-PLIST-001 | Search patient by name in patient list | High | Positive |
| TC-WF-PROV-PLIST-002 | Filter patients by Active status | Medium | Positive |
| TC-WF-PROV-PLIST-003 | Open patient charting from patient list | Critical | Positive |
| TC-WF-PROV-PLIST-004 | Toggle dependent visibility in patient list | Medium | Positive |
| TC-WF-PROV-PLIST-005 | Search with no matching results shows empty state | Low | Negative |

### TC-WF-PROV-PLIST-001: Search patient by name in patient list

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Provider is logged in, patients exist
- **Dependencies:** TC-WF-PROV-PREG-001
- **Steps:**
  1. Navigate to /ehr/patients
  2. Type patient last name in search box
  3. Wait for results (300ms debounce)
- **Expected Result:** Patient list filtered to show matching patients. Table displays Name, Email, DOB, Location, Provider, Phone, Last Visit, Status.
- **Test Data:** Search: last name from PREG-001
- **Automatable:** Yes

### TC-WF-PROV-PLIST-002: Filter patients by Active status

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Provider is logged in, patients exist
- **Dependencies:** TC-WF-PROV-PREG-001
- **Steps:**
  1. Navigate to patient list
  2. Click Filter button
  3. Select Status: Active
  4. Apply filter
- **Expected Result:** Only patients with ACTIVE status are shown in the table.
- **Test Data:** Status filter: ACTIVE
- **Automatable:** Yes

### TC-WF-PROV-PLIST-003: Open patient charting from patient list

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Provider is logged in, patient exists
- **Dependencies:** TC-WF-PROV-PREG-001
- **Steps:**
  1. Navigate to patient list
  2. Search for test patient
  3. Click on patient name
- **Expected Result:** Patient dashboard/facesheet opens at /ehr/patients/{id}/dashboard/facesheet in a new window.
- **Test Data:** Patient from PREG-001
- **Automatable:** Yes

### TC-WF-PROV-PLIST-004: Toggle dependent visibility in patient list

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Provider is logged in, patient with dependent exists
- **Dependencies:** TC-WF-PROV-PREG-002
- **Steps:**
  1. Navigate to patient list
  2. Click "View All Dependents"
  3. Verify dependents expanded
  4. Click "Hide All Dependents"
- **Expected Result:** Dependent rows expand/collapse under primary patient. Toggle button text changes accordingly.
- **Test Data:** Patient with dependent from PREG-002
- **Automatable:** Yes

### TC-WF-PROV-PLIST-005: Search with no matching results shows empty state

- **Priority:** Low
- **Category:** Negative
- **Preconditions:** Provider is logged in
- **Dependencies:** None
- **Steps:**
  1. Navigate to patient list
  2. Search for non-existent patient: "ZZZNONEXISTENT999"
- **Expected Result:** No patients found. Empty state or "No results" message displayed.
- **Test Data:** Search: ZZZNONEXISTENT999
- **Automatable:** Yes

---

## Step 5: Scheduling

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-SCHED-001 | Create new in-person appointment for patient | Critical | Positive |
| TC-WF-PROV-SCHED-002 | Create virtual/telehealth appointment | High | Positive |
| TC-WF-PROV-SCHED-003 | Update appointment status to Checked-In | Critical | Positive |
| TC-WF-PROV-SCHED-004 | Delete single occurrence appointment | High | Positive |
| TC-WF-PROV-SCHED-005 | Cannot change status of past appointment | Medium | Negative |
| TC-WF-PROV-SCHED-006 | Start visit note from appointment drawer | Critical | Positive |

### TC-WF-PROV-SCHED-001: Create new in-person appointment for patient

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Provider logged in, patient exists, location and apt type configured
- **Dependencies:** TC-WF-PROV-PREG-001
- **Steps:**
  1. Navigate to /ehr/scheduling
  2. Click to create new appointment
  3. Select patient, provider, location, appointment type
  4. Set date, start time, end time
  5. Set mode: In Person
  6. Enter reason for visit
  7. Submit
- **Expected Result:** Appointment created successfully. Appears on scheduling calendar. Success toast displayed.
- **Test Data:** mode: IN_PERSON, date: today, startTime: 09:00, endTime: 09:30
- **Automatable:** Yes

### TC-WF-PROV-SCHED-002: Create virtual/telehealth appointment

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Provider logged in, patient exists
- **Dependencies:** TC-WF-PROV-PREG-001
- **Steps:**
  1. Navigate to scheduling
  2. Create new appointment
  3. Set mode: Virtual
  4. Fill required fields
  5. Submit
- **Expected Result:** Virtual appointment created. Jitsi video link generated and displayed. "Join" button available on appointment drawer.
- **Test Data:** mode: VIRTUAL
- **Automatable:** Yes

### TC-WF-PROV-SCHED-003: Update appointment status to Checked-In

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Appointment exists with confirmed status
- **Dependencies:** TC-WF-PROV-SCHED-001
- **Steps:**
  1. Open appointment drawer for existing appointment
  2. Change status dropdown to "Checked In"
  3. Confirm status change
- **Expected Result:** Status updated to CHECKED_IN. Success toast: "Status updated successfully". Calendar reflects new status.
- **Test Data:** New status: CHECKED_IN
- **Automatable:** Yes

### TC-WF-PROV-SCHED-004: Delete single occurrence appointment

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Appointment exists, provider has delete permission
- **Dependencies:** TC-WF-PROV-SCHED-001
- **Steps:**
  1. Open appointment drawer
  2. Click Delete button
  3. Select "This" radio option
  4. Confirm deletion
- **Expected Result:** Appointment deleted. Success toast: "Appointment deleted successfully". Removed from calendar.
- **Test Data:** deleteMode: THIS_ONLY
- **Automatable:** Yes

### TC-WF-PROV-SCHED-005: Cannot change status of past appointment

- **Priority:** Medium
- **Category:** Negative
- **Preconditions:** Past appointment exists
- **Dependencies:** None
- **Steps:**
  1. Open appointment drawer for a past-dated appointment
  2. Try to change status dropdown
- **Expected Result:** Status dropdown is disabled for past appointments. No status change possible.
- **Test Data:** Appointment date in the past
- **Automatable:** Yes

### TC-WF-PROV-SCHED-006: Start visit note from appointment drawer

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Appointment is checked in
- **Dependencies:** TC-WF-PROV-SCHED-003
- **Steps:**
  1. Open appointment drawer for checked-in appointment
  2. Click "Start Visit Note" button
  3. Verify visit note page loads
- **Expected Result:** Navigates to /ehr/scheduling/visit-note/{mode}/{id}. Visit note form loads with patient context.
- **Test Data:** Checked-in appointment from SCHED-003
- **Automatable:** Yes

---

## Step 6: Triage (Vitals)

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-TRIAGE-001 | Record vitals with all standard measurements | Critical | Positive |
| TC-WF-PROV-TRIAGE-002 | Record vitals with clinical notes per measurement | High | Positive |
| TC-WF-PROV-TRIAGE-003 | Blood pressure validation rejects invalid format | Medium | Negative |
| TC-WF-PROV-TRIAGE-004 | Critical vitals trigger appropriate BMI categorization | Critical | Patient Safety |
| TC-WF-PROV-TRIAGE-005 | Save button disabled when form is pristine or invalid | Medium | Negative |

### TC-WF-PROV-TRIAGE-001: Record vitals with all standard measurements

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Patient charting page open, checked-in appointment
- **Dependencies:** TC-WF-PROV-SCHED-003
- **Steps:**
  1. Navigate to patient charting > Vitals tab
  2. Click to add vitals
  3. Enter Blood Pressure: 120/80
  4. Enter Heart Rate: 72
  5. Enter Respiration Rate: 16
  6. Enter Oxygen Saturation: 98
  7. Enter Temperature: 98.6
  8. Enter Weight: 170 lb
  9. Enter Height: 5'10"
  10. Verify BMI auto-calculates
  11. Click Save
- **Expected Result:** Vitals saved successfully. BMI auto-calculated (24.4 = Normal, green). Vitals appear in patient chart history.
- **Test Data:** BP: 120/80, HR: 72, RR: 16, SpO2: 98, Temp: 98.6, Weight: 170lb, Height: 5'10"
- **Automatable:** Yes

### TC-WF-PROV-TRIAGE-002: Record vitals with clinical notes per measurement

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Patient charting page open
- **Dependencies:** TC-WF-PROV-SCHED-003
- **Steps:**
  1. Navigate to Vitals form
  2. Enter Blood Pressure: 140/90
  3. Add BP Note: "Elevated, recheck in 10 min"
  4. Enter remaining vitals
  5. Click Save
- **Expected Result:** Vitals and notes saved. Notes visible in vitals history for each measurement.
- **Test Data:** BP: 140/90, bpNote: "Elevated, recheck in 10 min"
- **Automatable:** Yes

### TC-WF-PROV-TRIAGE-003: Blood pressure validation rejects invalid format

- **Priority:** Medium
- **Category:** Negative
- **Preconditions:** Vitals form open
- **Dependencies:** TC-WF-PROV-SCHED-003
- **Steps:**
  1. Enter Blood Pressure: abc/def
  2. Try to submit
- **Expected Result:** Validation error. BP must match format "120/80" (digits/digits). Max 6 characters.
- **Test Data:** BP: abc/def
- **Automatable:** Yes

### TC-WF-PROV-TRIAGE-004: Critical vitals trigger appropriate BMI categorization

- **Priority:** Critical
- **Category:** Patient Safety
- **Preconditions:** Vitals form open
- **Dependencies:** TC-WF-PROV-SCHED-003
- **Steps:**
  1. Enter Weight: 250 lb
  2. Enter Height: 5'5"
  3. Verify BMI auto-calculates
  4. Check BMI color coding
- **Expected Result:** BMI calculates to ~41.6 = Obese (Red indicator). BMI category clearly visible to provider.
- **Test Data:** Weight: 250lb, Height: 5'5"
- **Automatable:** Yes

### TC-WF-PROV-TRIAGE-005: Save button disabled when form is pristine or invalid

- **Priority:** Medium
- **Category:** Negative
- **Preconditions:** Vitals form open
- **Dependencies:** TC-WF-PROV-SCHED-003
- **Steps:**
  1. Open vitals form without entering data
  2. Check Save button state
- **Expected Result:** Save button is disabled when form has no changes (isDirty=false) or is invalid.
- **Test Data:** No data entered
- **Automatable:** Yes

---

## Step 7: Encounter (SOAP)

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-ENC-001 | Start SOAP note encounter from visit note page | Critical | Positive |
| TC-WF-PROV-ENC-002 | Start H&P note encounter | High | Positive |
| TC-WF-PROV-ENC-003 | Access clinical side panel tabs during encounter | High | Positive |
| TC-WF-PROV-ENC-004 | View intake forms from encounter page | Medium | Positive |
| TC-WF-PROV-ENC-005 | Add lab order from encounter Notes menu | High | Positive |
| TC-WF-PROV-ENC-006 | Add prescription from encounter Rx menu | High | Positive |
| TC-WF-PROV-ENC-007 | Edit encounter button toggles editable mode | Medium | Positive |

### TC-WF-PROV-ENC-001: Start SOAP note encounter from visit note page

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Provider has started visit note from checked-in appointment
- **Dependencies:** TC-WF-PROV-SCHED-006
- **Steps:**
  1. On visit note page, select Note Type: SOAP
  2. Select a SOAP Note template from dropdown
  3. Verify SOAP note form loads with template sections
- **Expected Result:** SOAP note form loads with Subjective, Objective, Assessment, Plan sections pre-populated from template.
- **Test Data:** noteType: SOAP, template: first available
- **Automatable:** Yes

### TC-WF-PROV-ENC-002: Start H&P note encounter

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Visit note page open
- **Dependencies:** TC-WF-PROV-SCHED-006
- **Steps:**
  1. Select Note Type: H&P
  2. Select H&P Note template
  3. Verify H&P note form loads
- **Expected Result:** H&P note form loads with History & Physical sections from template.
- **Test Data:** noteType: complete_hp
- **Automatable:** Yes

### TC-WF-PROV-ENC-003: Access clinical side panel tabs during encounter

- **Priority:** High
- **Category:** Positive
- **Preconditions:** SOAP note encounter started
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. In visit note view, open side panel
  2. Switch between Clinical, History, Encounter tabs
  3. Verify each tab loads patient data
- **Expected Result:** Side panel shows Clinical tab (allergies, meds, vitals), History tab (past medical/surgical/family/social), Encounter tab (current encounter data).
- **Test Data:** N/A
- **Automatable:** Yes

### TC-WF-PROV-ENC-004: View intake forms from encounter page

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Encounter started, patient has submitted intake forms
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Click "Intake(N)" button
  2. Verify popover shows list of forms
  3. Check status chips (Submitted/Not Submitted)
  4. Click on a submitted form
- **Expected Result:** Intake popover shows forms with status. Clicking opens QuestionnaireFormViewer modal with form content.
- **Test Data:** Pre-submitted questionnaire
- **Automatable:** Yes

### TC-WF-PROV-ENC-005: Add lab order from encounter Notes menu

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Encounter started
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Click "Orders" dropdown menu
  2. Select "Lab order"
  3. Verify AddLabOrder modal opens
- **Expected Result:** Lab order modal opens within encounter context. Patient and encounter pre-populated.
- **Test Data:** N/A
- **Automatable:** Yes

### TC-WF-PROV-ENC-006: Add prescription from encounter Rx menu

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Encounter started
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Click "Rx" dropdown menu
  2. Select "Prescription form"
  3. Verify prescription form opens
- **Expected Result:** Prescription form opens within encounter context.
- **Test Data:** N/A
- **Automatable:** Yes

### TC-WF-PROV-ENC-007: Edit encounter button toggles editable mode

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Encounter loaded in read-only mode
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Verify encounter loads in non-editable mode
  2. Click "Edit Encounter" button
  3. Verify fields become editable
- **Expected Result:** Edit Encounter button toggles isEditable state. Form fields become interactive.
- **Test Data:** N/A
- **Automatable:** Yes

---

## Step 8: Diagnoses

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-DIAG-001 | Add active diagnosis (ICD-10 code) to patient | Critical | Positive |
| TC-WF-PROV-DIAG-002 | Search and filter diagnoses by type (Acute/Chronic) | Medium | Positive |
| TC-WF-PROV-DIAG-003 | Resolve an active diagnosis | High | Positive |
| TC-WF-PROV-DIAG-004 | Print all diagnoses as PDF | Medium | Positive |
| TC-WF-PROV-DIAG-005 | Search for diagnosis problem with no results | Low | Edge Case |
| TC-WF-PROV-DIAG-006 | Non-provider role cannot add diagnosis | Critical | RBAC |

### TC-WF-PROV-DIAG-001: Add active diagnosis (ICD-10 code) to patient

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Patient charting open, encounter active
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Navigate to Diagnosis tab in patient charting
  2. Click "Add Problem" button
  3. Search for ICD-10 code: J06.9
  4. Select "Acute upper respiratory infection, unspecified"
  5. Set type (Acute/Chronic)
  6. Save
- **Expected Result:** Diagnosis added to Active tab. ICD-10 code and description displayed in diagnosis list.
- **Test Data:** ICD-10: J06.9 - Acute upper respiratory infection, unspecified, type: Acute
- **Automatable:** Yes

### TC-WF-PROV-DIAG-002: Search and filter diagnoses by type (Acute/Chronic)

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Patient has active diagnoses of both types
- **Dependencies:** TC-WF-PROV-DIAG-001
- **Steps:**
  1. Navigate to Diagnosis tab
  2. Click Filter
  3. Select Type: Acute
  4. Verify only acute diagnoses shown
  5. Change to Type: Chronic
  6. Verify only chronic diagnoses shown
- **Expected Result:** Filter correctly shows only diagnoses matching selected type.
- **Test Data:** Filter type: ACUTE, then CHRONIC
- **Automatable:** Yes

### TC-WF-PROV-DIAG-003: Resolve an active diagnosis

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Active diagnosis exists
- **Dependencies:** TC-WF-PROV-DIAG-001
- **Steps:**
  1. Navigate to Diagnosis > Active tab
  2. Find the diagnosis
  3. Mark as resolved
  4. Switch to Resolved tab
- **Expected Result:** Diagnosis moved from Active to Resolved tab. Resolved date recorded.
- **Test Data:** Diagnosis from DIAG-001
- **Automatable:** Yes

### TC-WF-PROV-DIAG-004: Print all diagnoses as PDF

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Patient has diagnoses
- **Dependencies:** TC-WF-PROV-DIAG-001
- **Steps:**
  1. Navigate to Diagnosis tab
  2. Click "Print All" button
  3. Verify PDF generates
- **Expected Result:** PDF generated via generateDiagnosisPdf API. PDF viewer modal opens with diagnosis list.
- **Test Data:** N/A
- **Automatable:** Yes

### TC-WF-PROV-DIAG-005: Search for diagnosis problem with no results

- **Priority:** Low
- **Category:** Edge Case
- **Preconditions:** Diagnosis tab open
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Type "ZZZNONEXISTENT" in search box
  2. Wait for results
- **Expected Result:** No diagnoses found. Empty state displayed.
- **Test Data:** Search: ZZZNONEXISTENT
- **Automatable:** Yes

### TC-WF-PROV-DIAG-006: Non-provider role cannot add diagnosis

- **Priority:** Critical
- **Category:** RBAC
- **Preconditions:** Logged in as role without create diagnosis permission
- **Dependencies:** None
- **Steps:**
  1. Navigate to patient Diagnosis tab
  2. Check if "Add Problem" button is visible
- **Expected Result:** "Add Problem" button is hidden or disabled for users without create permission.
- **Test Data:** Non-provider role credentials
- **Automatable:** Yes

---

## Step 9: Medications / Prescriptions

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-RX-001 | Add new medication to active medication list | Critical | Positive |
| TC-WF-PROV-RX-002 | E-Prescribe medication | Critical | Positive |
| TC-WF-PROV-RX-003 | Print selected medications as PDF | Medium | Positive |
| TC-WF-PROV-RX-004 | Delete medication from active list | High | Positive |
| TC-WF-PROV-RX-005 | Drug interaction alert when prescribing conflicting medication | Critical | Patient Safety |
| TC-WF-PROV-RX-006 | Switch between Active, Pending, and Past medication tabs | Medium | Positive |

### TC-WF-PROV-RX-001: Add new medication to active medication list

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Patient charting open, encounter active
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Navigate to Medication tab
  2. Click "Add Medication" button
  3. Search for medication
  4. Fill dosage, frequency, route
  5. Save
- **Expected Result:** Medication added to Active tab. Medication name, dosage, and frequency displayed.
- **Test Data:** Medication: Amoxicillin 500mg, Frequency: TID, Route: Oral
- **Automatable:** Yes

### TC-WF-PROV-RX-002: E-Prescribe medication

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Patient has active encounter and linked pharmacy
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Navigate to Medication tab
  2. Click "E-Prescribe" button
  3. Fill prescription details
  4. Select pharmacy
  5. Submit e-prescription
- **Expected Result:** E-prescription submitted successfully. Medication moves to appropriate status. Pharmacy notification sent.
- **Test Data:** Medication details + linked pharmacy
- **Automatable:** Yes

### TC-WF-PROV-RX-003: Print selected medications as PDF

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Patient has active medications
- **Dependencies:** TC-WF-PROV-RX-001
- **Steps:**
  1. Navigate to Medication > Active tab
  2. Select multiple medications via checkboxes
  3. Click "Print" button
- **Expected Result:** PDF generated for selected medications. PDF viewer opens with medication list.
- **Test Data:** Select 2+ medications
- **Automatable:** Yes

### TC-WF-PROV-RX-004: Delete medication from active list

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Active medication exists
- **Dependencies:** TC-WF-PROV-RX-001
- **Steps:**
  1. Navigate to Medication > Active tab
  2. Find medication to delete
  3. Click delete action
  4. Confirm deletion
- **Expected Result:** Medication deleted. Success message displayed. Removed from active list.
- **Test Data:** Medication from RX-001
- **Automatable:** Yes

### TC-WF-PROV-RX-005: Drug interaction alert when prescribing conflicting medication

- **Priority:** Critical
- **Category:** Patient Safety
- **Preconditions:** Patient has active medication that conflicts with new prescription
- **Dependencies:** TC-WF-PROV-RX-001
- **Steps:**
  1. Patient has active Warfarin
  2. Attempt to prescribe Aspirin
  3. Check for drug interaction alert
- **Expected Result:** Drug interaction alert displayed warning about Warfarin-Aspirin interaction. Provider must acknowledge before proceeding.
- **Test Data:** Active: Warfarin, New: Aspirin
- **Automatable:** Yes

### TC-WF-PROV-RX-006: Switch between Active, Pending, and Past medication tabs

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Patient has medications in multiple statuses
- **Dependencies:** TC-WF-PROV-RX-001
- **Steps:**
  1. Click Active tab - verify active meds
  2. Click Pending tab - verify pending meds
  3. Click Past tab - verify past meds
- **Expected Result:** Each tab shows medications filtered by correct status. Counts accurate.
- **Test Data:** N/A
- **Automatable:** Yes

---

## Step 10: Lab Orders

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-LAB-001 | Create new lab order for patient | Critical | Positive |
| TC-WF-PROV-LAB-002 | Add lab result for patient | High | Positive |
| TC-WF-PROV-LAB-003 | Add Point of Care (POC) lab result | High | Positive |
| TC-WF-PROV-LAB-004 | Print all lab orders as PDF | Medium | Positive |
| TC-WF-PROV-LAB-005 | Critical lab value triggers alert | Critical | Patient Safety |
| TC-WF-PROV-LAB-006 | Non-provider role cannot create lab orders | Critical | RBAC |

### TC-WF-PROV-LAB-001: Create new lab order for patient

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Patient charting open, encounter active
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Navigate to Labs tab
  2. Click "Add Lab Order" button
  3. Select lab tests
  4. Set priority and notes
  5. Submit order
- **Expected Result:** Lab order created. Appears in Lab Orders tab. Order status: Pending.
- **Test Data:** Lab test: CBC, Priority: Routine
- **Automatable:** Yes

### TC-WF-PROV-LAB-002: Add lab result for patient

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Patient charting open
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Navigate to Labs > Lab Results tab
  2. Click "Add Lab Result"
  3. Enter lab result data
  4. Save
- **Expected Result:** Lab result saved and visible in Lab Results tab.
- **Test Data:** Lab result values
- **Automatable:** Yes

### TC-WF-PROV-LAB-003: Add Point of Care (POC) lab result

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Patient charting open, POC tests configured
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Navigate to Labs > POC Results tab
  2. Click "Add POC Result"
  3. Select POC test type
  4. Enter result
  5. Save
- **Expected Result:** POC result saved and visible in POC Results tab.
- **Test Data:** POC test type and result values
- **Automatable:** Yes

### TC-WF-PROV-LAB-004: Print all lab orders as PDF

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Patient has lab orders
- **Dependencies:** TC-WF-PROV-LAB-001
- **Steps:**
  1. Navigate to Labs > Lab Orders tab
  2. Click "Print All" button
  3. Verify PDF generates
- **Expected Result:** PDF generated via generateLabOrdersPdf API. PDF viewer opens.
- **Test Data:** N/A
- **Automatable:** Yes

### TC-WF-PROV-LAB-005: Critical lab value triggers alert

- **Priority:** Critical
- **Category:** Patient Safety
- **Preconditions:** Lab result with critical value entered
- **Dependencies:** TC-WF-PROV-LAB-002
- **Steps:**
  1. Add lab result with critical value (e.g., Glucose > 500 mg/dL)
  2. Save result
  3. Check for critical value alert
- **Expected Result:** Critical lab value flagged with alert indicator. Provider notified of abnormal result requiring immediate attention.
- **Test Data:** Glucose: 550 mg/dL (critical high)
- **Automatable:** Yes

### TC-WF-PROV-LAB-006: Non-provider role cannot create lab orders

- **Priority:** Critical
- **Category:** RBAC
- **Preconditions:** Logged in as role without lab order create permission
- **Dependencies:** None
- **Steps:**
  1. Navigate to patient Labs tab
  2. Check if "Add Lab Order" button is visible
- **Expected Result:** "Add Lab Order" button hidden for users without create permission.
- **Test Data:** Non-provider role
- **Automatable:** Yes

---

## Step 11: Referrals

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-REF-001 | Create outbound specialist referral | Critical | Positive |
| TC-WF-PROV-REF-002 | Create imaging referral | High | Positive |
| TC-WF-PROV-REF-003 | Download referral as PDF | Medium | Positive |
| TC-WF-PROV-REF-004 | Delete referral with confirmation dialog | High | Positive |
| TC-WF-PROV-REF-005 | Filter referrals by type and date range | Medium | Positive |
| TC-WF-PROV-REF-006 | Send referral via email | Medium | Positive |

### TC-WF-PROV-REF-001: Create outbound specialist referral

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Provider logged in, patient exists, contact directory populated
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Navigate to Referrals page
  2. Click "Add Referral" button
  3. Select referral type: Specialist
  4. Select Referred By provider
  5. Select Referred To from contact directory
  6. Fill referral reason and notes
  7. Submit
- **Expected Result:** Referral created. Appears in referrals list. Success toast displayed.
- **Test Data:** type: SPECIALIST, referredTo: external specialist
- **Automatable:** Yes

### TC-WF-PROV-REF-002: Create imaging referral

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Provider logged in, patient exists
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Click "Add Referral"
  2. Select type: Imaging
  3. Fill referral details
  4. Submit
- **Expected Result:** Imaging referral created. Type shows as "Imaging" in referrals list.
- **Test Data:** type: IMAGING
- **Automatable:** Yes

### TC-WF-PROV-REF-003: Download referral as PDF

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Referral exists
- **Dependencies:** TC-WF-PROV-REF-001
- **Steps:**
  1. Find referral in list
  2. Click Download PDF action
  3. Verify PDF generates
- **Expected Result:** Referral PDF generated via generateReferralPdf. PDF viewer opens.
- **Test Data:** Referral from REF-001
- **Automatable:** Yes

### TC-WF-PROV-REF-004: Delete referral with confirmation dialog

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Referral exists, provider has delete permission
- **Dependencies:** TC-WF-PROV-REF-001
- **Steps:**
  1. Find referral in list
  2. Click Delete action
  3. Confirmation dialog: "Are you sure you want to delete this referral?"
  4. Click Delete
- **Expected Result:** Referral deleted. Success toast: "Referral deleted successfully". Removed from list.
- **Test Data:** Referral from REF-001
- **Automatable:** Yes

### TC-WF-PROV-REF-005: Filter referrals by type and date range

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Multiple referrals exist
- **Dependencies:** TC-WF-PROV-REF-001
- **Steps:**
  1. Click Filter button
  2. Set Type: Specialist
  3. Set date range: last 30 days
  4. Apply filter
- **Expected Result:** Only specialist referrals within date range displayed.
- **Test Data:** type: specialist, dateRange: last 30 days
- **Automatable:** Yes

### TC-WF-PROV-REF-006: Send referral via email

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Referral exists
- **Dependencies:** TC-WF-PROV-REF-001
- **Steps:**
  1. Find referral in list
  2. Click Send Email action
  3. Fill email dialog
  4. Send
- **Expected Result:** Email sent with referral details. Success confirmation displayed.
- **Test Data:** Recipient email
- **Automatable:** Yes

---

## Step 12: Sign Encounter

| TC ID | Title | Priority | Category |
|-------|-------|----------|----------|
| TC-WF-PROV-SIGN-001 | Sign completed SOAP note encounter | Critical | Positive |
| TC-WF-PROV-SIGN-002 | Download signed encounter summary as PDF | High | Positive |
| TC-WF-PROV-SIGN-003 | Amend a signed encounter | High | Positive |
| TC-WF-PROV-SIGN-004 | Cannot sign encounter without diagnosis | Critical | Data Integrity |
| TC-WF-PROV-SIGN-005 | Share signed encounter summary | Medium | Positive |
| TC-WF-PROV-SIGN-006 | Breadcrumb navigation from encounter summary back to scheduling | Low | Positive |

### TC-WF-PROV-SIGN-001: Sign completed SOAP note encounter

- **Priority:** Critical
- **Category:** Positive
- **Preconditions:** Encounter has SOAP note with diagnosis and CPT codes
- **Dependencies:** TC-WF-PROV-DIAG-001
- **Steps:**
  1. Navigate to encounter summary
  2. Review all sections (Subjective, Objective, Assessment, Plan)
  3. Verify diagnoses and CPT codes present
  4. Sign the encounter
- **Expected Result:** Encounter signed successfully. Status changes to Signed. Encounter becomes read-only. Appears in signed visits.
- **Test Data:** Encounter with diagnosis J06.9 and CPT 99213
- **Automatable:** Yes

### TC-WF-PROV-SIGN-002: Download signed encounter summary as PDF

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Signed encounter exists
- **Dependencies:** TC-WF-PROV-SIGN-001
- **Steps:**
  1. Navigate to encounter summary
  2. Click "Download" button
  3. Verify PDF generates
- **Expected Result:** PDF generated via generateSoapNotePdf. PDF viewer modal opens with complete encounter documentation.
- **Test Data:** Signed encounter from SIGN-001
- **Automatable:** Yes

### TC-WF-PROV-SIGN-003: Amend a signed encounter

- **Priority:** High
- **Category:** Positive
- **Preconditions:** Signed encounter exists
- **Dependencies:** TC-WF-PROV-SIGN-001
- **Steps:**
  1. Navigate to signed encounter summary
  2. Click "Amend" button
  3. Make amendment to note
  4. Save amendment
- **Expected Result:** Amendment added to encounter with timestamp. Original content preserved with amendment clearly marked.
- **Test Data:** Amendment text
- **Automatable:** Yes

### TC-WF-PROV-SIGN-004: Cannot sign encounter without diagnosis

- **Priority:** Critical
- **Category:** Data Integrity
- **Preconditions:** Encounter exists without diagnosis or CPT codes
- **Dependencies:** TC-WF-PROV-ENC-001
- **Steps:**
  1. Create encounter without adding diagnosis
  2. Attempt to sign encounter
- **Expected Result:** Signing blocked. Error/warning indicates diagnosis and CPT codes are required before signing.
- **Test Data:** Encounter without diagnosis
- **Automatable:** Yes

### TC-WF-PROV-SIGN-005: Share signed encounter summary

- **Priority:** Medium
- **Category:** Positive
- **Preconditions:** Signed encounter exists
- **Dependencies:** TC-WF-PROV-SIGN-001
- **Steps:**
  1. Navigate to signed encounter summary
  2. Click "Share" button
  3. Select sharing method
  4. Confirm share
- **Expected Result:** Encounter summary shared via selected method. Confirmation displayed.
- **Test Data:** Share method
- **Automatable:** Yes

### TC-WF-PROV-SIGN-006: Breadcrumb navigation from encounter summary back to scheduling

- **Priority:** Low
- **Category:** Positive
- **Preconditions:** Encounter summary page open
- **Dependencies:** TC-WF-PROV-SIGN-001
- **Steps:**
  1. On encounter summary page
  2. Click "Signed Visits" breadcrumb link
- **Expected Result:** Navigates back to /ehr/scheduling. Scheduling page loads.
- **Test Data:** N/A
- **Automatable:** Yes

---

