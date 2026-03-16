const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const date = new Date().toISOString().split('T')[0];
const outputDir = path.resolve(__dirname);
const xlsxPath = path.join(outputDir, `WorkflowTestCases-Provider-${date}.xlsx`);
const mdPath = path.join(outputDir, `WorkflowTestCases-Provider-${date}.md`);

// ── Workflow Steps ──────────────────────────────────────────────────────────
const workflowSteps = [
  { step: 1, name: 'Login', page: 'AuthLogin (Keycloak SSO)', dependsOn: 'None', level: 0, uiOrApi: 'UI', abbr: 'LOGIN' },
  { step: 2, name: 'Dashboard', page: 'EHRMainPage', dependsOn: 'Login', level: 0, uiOrApi: 'UI', abbr: 'DASH' },
  { step: 3, name: 'Patient Registration', page: 'PatientSignupForm', dependsOn: 'Dashboard', level: 2, uiOrApi: 'UI', abbr: 'PREG' },
  { step: 4, name: 'Patient List', page: 'Patients/index', dependsOn: 'Patient', level: 2, uiOrApi: 'UI', abbr: 'PLIST' },
  { step: 5, name: 'Scheduling', page: 'scheduling/index + AppointmentDrawer', dependsOn: 'Patient + Provider + Location + AptType', level: 3, uiOrApi: 'UI', abbr: 'SCHED' },
  { step: 6, name: 'Triage (Vitals)', page: 'AddVitals', dependsOn: 'Checked-in Appointment', level: 4, uiOrApi: 'UI', abbr: 'TRIAGE' },
  { step: 7, name: 'Encounter (SOAP)', page: 'visit-notes/index', dependsOn: 'Appointment', level: 5, uiOrApi: 'UI', abbr: 'ENC' },
  { step: 8, name: 'Diagnoses', page: 'Diagnosis/index', dependsOn: 'Encounter', level: 6, uiOrApi: 'UI', abbr: 'DIAG' },
  { step: 9, name: 'Medications / Prescriptions', page: 'Medication/index', dependsOn: 'Encounter', level: 6, uiOrApi: 'UI', abbr: 'RX' },
  { step: 10, name: 'Lab Orders', page: 'Labs/index', dependsOn: 'Encounter', level: 6, uiOrApi: 'UI', abbr: 'LAB' },
  { step: 11, name: 'Referrals', page: 'Referral/index', dependsOn: 'Encounter + Patient', level: 6, uiOrApi: 'UI', abbr: 'REF' },
  { step: 12, name: 'Sign Encounter', page: 'EncounterSummary', dependsOn: 'Encounter + Diagnosis + CPT', level: 7, uiOrApi: 'UI', abbr: 'SIGN' },
];

// ── Test Case Definitions ───────────────────────────────────────────────────
const testCases = {
  LOGIN: [
    { id: 'TC-WF-PROV-LOGIN-001', title: 'Provider login via Keycloak SSO with valid credentials', priority: 'Critical', category: 'Positive', preconditions: 'Provider user exists in Keycloak', dependencies: 'None', steps: '1. Navigate to app URL\n2. Keycloak login page loads\n3. Enter valid email and password\n4. Click Sign In', expectedResult: 'User is authenticated, redirected to /ehr/dashboard. Access token stored in session.', testData: 'Valid provider email/password from Keycloak', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-LOGIN-002', title: 'Provider login persists session via token refresh', priority: 'High', category: 'Positive', preconditions: 'Provider is logged in', dependencies: 'TC-WF-PROV-LOGIN-001', steps: '1. Login successfully\n2. Wait for token near expiry\n3. Perform an action triggering API call', expectedResult: 'Token is silently refreshed. User remains logged in without re-authentication.', testData: 'Valid provider credentials', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-LOGIN-003', title: 'Login fails with invalid credentials', priority: 'Critical', category: 'Negative', preconditions: 'Keycloak is accessible', dependencies: 'None', steps: '1. Navigate to app URL\n2. Enter invalid email/password\n3. Click Sign In', expectedResult: 'Error message displayed. User remains on login page. No token issued.', testData: 'email: wrong@test.com, password: WrongPass123!', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-LOGIN-004', title: 'Login with empty credentials shows validation errors', priority: 'Medium', category: 'Negative', preconditions: 'Keycloak is accessible', dependencies: 'None', steps: '1. Navigate to app URL\n2. Leave email and password empty\n3. Click Sign In', expectedResult: 'Keycloak validation errors displayed for required fields.', testData: 'email: empty, password: empty', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-LOGIN-005', title: 'Non-provider role cannot access EHR dashboard', priority: 'Critical', category: 'RBAC', preconditions: 'User exists with non-provider role (e.g., Patient)', dependencies: 'None', steps: '1. Login with patient-role credentials\n2. Attempt to navigate to /ehr/dashboard', expectedResult: 'Access denied or redirected to appropriate role-based dashboard. EHR module is not accessible.', testData: 'Patient role credentials', automatable: 'Yes', status: 'Draft' },
  ],
  DASH: [
    { id: 'TC-WF-PROV-DASH-001', title: 'EHR Dashboard loads with correct sections for provider', priority: 'High', category: 'Positive', preconditions: 'Provider is logged in', dependencies: 'TC-WF-PROV-LOGIN-001', steps: '1. Login as provider\n2. Verify dashboard loads\n3. Check for Tasks, Lab Results, eRx Requests, Unsigned Encounters sections', expectedResult: 'Dashboard loads with all four sections visible: Tasks, Lab Results, eRx Requests, Unsigned Encounters.', testData: 'N/A', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-DASH-002', title: 'Dashboard shows pending tasks count for provider', priority: 'High', category: 'Positive', preconditions: 'Provider is logged in, tasks exist', dependencies: 'TC-WF-PROV-LOGIN-001', steps: '1. Navigate to dashboard\n2. Check Tasks section\n3. Verify task count and list', expectedResult: 'Tasks section shows count of pending tasks. Task list displays task titles, due dates, and status.', testData: 'Pre-seeded tasks via API', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-DASH-003', title: 'Dashboard Unsigned Encounters section shows encounters requiring signature', priority: 'Critical', category: 'Positive', preconditions: 'Provider has unsigned encounters', dependencies: 'TC-WF-PROV-LOGIN-001', steps: '1. Navigate to dashboard\n2. Check Unsigned Encounters section\n3. Click on an unsigned encounter', expectedResult: 'Unsigned encounters listed with patient name, date, note type. Clicking opens the encounter for review/signing.', testData: 'Pre-seeded unsigned encounter via API', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-DASH-004', title: 'Dashboard navigation to Patients list', priority: 'Medium', category: 'Positive', preconditions: 'Provider is logged in', dependencies: 'TC-WF-PROV-LOGIN-001', steps: '1. From dashboard, navigate to Patients section via sidebar\n2. Verify patients list loads', expectedResult: 'Patient list page loads at /ehr/patients with search, filters, and patient table.', testData: 'N/A', automatable: 'Yes', status: 'Draft' },
  ],
  PREG: [
    { id: 'TC-WF-PROV-PREG-001', title: 'Register new patient with all required fields', priority: 'Critical', category: 'Positive', preconditions: 'Provider is logged in, on patient list page', dependencies: 'TC-WF-PROV-DASH-001', steps: '1. Click "New Patient" button\n2. Fill First Name, Last Name, DOB, Sex, State, Phone Number\n3. Fill Address Line 1, City, State, Zip Code\n4. Submit registration form', expectedResult: 'Patient created successfully. Success message displayed. Patient appears in patient list.', testData: 'firstName: TestPatient, lastName: WF{timestamp}, dob: 1985-06-15, sex: Male, state: CA, phone: 5550200, address: 456 Patient Ave, city: Test City, zip: 90210', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PREG-002', title: 'Register patient with dependent member', priority: 'High', category: 'Positive', preconditions: 'Provider is logged in', dependencies: 'TC-WF-PROV-DASH-001', steps: '1. Click "New Patient"\n2. Fill primary member details\n3. Click "Add Dependent"\n4. Fill dependent First Name, Last Name, DOB, Sex, Relationship\n5. Check "Dependent address is same as primary member"\n6. Submit', expectedResult: 'Primary patient and dependent created. Both appear in patient list. Dependent linked to primary.', testData: 'Primary: John Doe, Dependent: Jane Doe, Relationship: Spouse', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PREG-003', title: 'Patient registration fails with missing required fields', priority: 'High', category: 'Negative', preconditions: 'Provider is logged in', dependencies: 'TC-WF-PROV-DASH-001', steps: '1. Click "New Patient"\n2. Leave First Name empty\n3. Leave DOB empty\n4. Attempt to submit', expectedResult: 'Validation errors shown: "First name is required.", "Date of birth is required." Form is not submitted.', testData: 'firstName: empty, dob: empty', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PREG-004', title: 'Patient registration rejects invalid email format', priority: 'Medium', category: 'Negative', preconditions: 'Provider is logged in', dependencies: 'TC-WF-PROV-DASH-001', steps: '1. Click "New Patient"\n2. Fill all required fields\n3. Enter invalid email: "not-an-email"\n4. Attempt to submit', expectedResult: 'Validation error: "Please enter a valid email address." Form is not submitted.', testData: 'email: not-an-email', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PREG-005', title: 'Patient registration rejects future date of birth', priority: 'Medium', category: 'Negative', preconditions: 'Provider is logged in', dependencies: 'TC-WF-PROV-DASH-001', steps: '1. Click "New Patient"\n2. Fill all required fields\n3. Set DOB to a future date\n4. Attempt to submit', expectedResult: 'Validation error: "Date cannot be in the future." Form is not submitted.', testData: 'dob: 2030-01-01', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PREG-006', title: 'Patient registration rejects invalid phone number', priority: 'Medium', category: 'Negative', preconditions: 'Provider is logged in', dependencies: 'TC-WF-PROV-DASH-001', steps: '1. Click "New Patient"\n2. Fill all required fields\n3. Enter phone: 123\n4. Attempt to submit', expectedResult: 'Validation error: "Please enter a valid phone number." (must be 10 digits)', testData: 'phone: 123', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PREG-007', title: 'Patient registration with XSS payload in name fields', priority: 'Critical', category: 'Security', preconditions: 'Provider is logged in', dependencies: 'TC-WF-PROV-DASH-001', steps: '1. Click "New Patient"\n2. Enter firstName: <script>alert("xss")</script>\n3. Enter lastName: normal\n4. Fill other required fields\n5. Attempt to submit', expectedResult: 'Validation error due to special characters or input is sanitized. XSS payload is never rendered as executable script.', testData: 'firstName: <script>alert("xss")</script>', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PREG-008', title: 'Patient registration with boundary value names (2 chars min, 64 chars max)', priority: 'Low', category: 'Edge Case', preconditions: 'Provider is logged in', dependencies: 'TC-WF-PROV-DASH-001', steps: '1. Click "New Patient"\n2. Enter firstName with exactly 2 characters\n3. Enter lastName with exactly 64 characters\n4. Fill other required fields\n5. Submit', expectedResult: 'Patient created successfully with min/max length names.', testData: 'firstName: Ab, lastName: A(x64)', automatable: 'Yes', status: 'Draft' },
  ],
  PLIST: [
    { id: 'TC-WF-PROV-PLIST-001', title: 'Search patient by name in patient list', priority: 'High', category: 'Positive', preconditions: 'Provider is logged in, patients exist', dependencies: 'TC-WF-PROV-PREG-001', steps: '1. Navigate to /ehr/patients\n2. Type patient last name in search box\n3. Wait for results (300ms debounce)', expectedResult: 'Patient list filtered to show matching patients. Table displays Name, Email, DOB, Location, Provider, Phone, Last Visit, Status.', testData: 'Search: last name from PREG-001', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PLIST-002', title: 'Filter patients by Active status', priority: 'Medium', category: 'Positive', preconditions: 'Provider is logged in, patients exist', dependencies: 'TC-WF-PROV-PREG-001', steps: '1. Navigate to patient list\n2. Click Filter button\n3. Select Status: Active\n4. Apply filter', expectedResult: 'Only patients with ACTIVE status are shown in the table.', testData: 'Status filter: ACTIVE', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PLIST-003', title: 'Open patient charting from patient list', priority: 'Critical', category: 'Positive', preconditions: 'Provider is logged in, patient exists', dependencies: 'TC-WF-PROV-PREG-001', steps: '1. Navigate to patient list\n2. Search for test patient\n3. Click on patient name', expectedResult: 'Patient dashboard/facesheet opens at /ehr/patients/{id}/dashboard/facesheet in a new window.', testData: 'Patient from PREG-001', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PLIST-004', title: 'Toggle dependent visibility in patient list', priority: 'Medium', category: 'Positive', preconditions: 'Provider is logged in, patient with dependent exists', dependencies: 'TC-WF-PROV-PREG-002', steps: '1. Navigate to patient list\n2. Click "View All Dependents"\n3. Verify dependents expanded\n4. Click "Hide All Dependents"', expectedResult: 'Dependent rows expand/collapse under primary patient. Toggle button text changes accordingly.', testData: 'Patient with dependent from PREG-002', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-PLIST-005', title: 'Search with no matching results shows empty state', priority: 'Low', category: 'Negative', preconditions: 'Provider is logged in', dependencies: 'None', steps: '1. Navigate to patient list\n2. Search for non-existent patient: "ZZZNONEXISTENT999"', expectedResult: 'No patients found. Empty state or "No results" message displayed.', testData: 'Search: ZZZNONEXISTENT999', automatable: 'Yes', status: 'Draft' },
  ],
  SCHED: [
    { id: 'TC-WF-PROV-SCHED-001', title: 'Create new in-person appointment for patient', priority: 'Critical', category: 'Positive', preconditions: 'Provider logged in, patient exists, location and apt type configured', dependencies: 'TC-WF-PROV-PREG-001', steps: '1. Navigate to /ehr/scheduling\n2. Click to create new appointment\n3. Select patient, provider, location, appointment type\n4. Set date, start time, end time\n5. Set mode: In Person\n6. Enter reason for visit\n7. Submit', expectedResult: 'Appointment created successfully. Appears on scheduling calendar. Success toast displayed.', testData: 'mode: IN_PERSON, date: today, startTime: 09:00, endTime: 09:30', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-SCHED-002', title: 'Create virtual/telehealth appointment', priority: 'High', category: 'Positive', preconditions: 'Provider logged in, patient exists', dependencies: 'TC-WF-PROV-PREG-001', steps: '1. Navigate to scheduling\n2. Create new appointment\n3. Set mode: Virtual\n4. Fill required fields\n5. Submit', expectedResult: 'Virtual appointment created. Jitsi video link generated and displayed. "Join" button available on appointment drawer.', testData: 'mode: VIRTUAL', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-SCHED-003', title: 'Update appointment status to Checked-In', priority: 'Critical', category: 'Positive', preconditions: 'Appointment exists with confirmed status', dependencies: 'TC-WF-PROV-SCHED-001', steps: '1. Open appointment drawer for existing appointment\n2. Change status dropdown to "Checked In"\n3. Confirm status change', expectedResult: 'Status updated to CHECKED_IN. Success toast: "Status updated successfully". Calendar reflects new status.', testData: 'New status: CHECKED_IN', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-SCHED-004', title: 'Delete single occurrence appointment', priority: 'High', category: 'Positive', preconditions: 'Appointment exists, provider has delete permission', dependencies: 'TC-WF-PROV-SCHED-001', steps: '1. Open appointment drawer\n2. Click Delete button\n3. Select "This" radio option\n4. Confirm deletion', expectedResult: 'Appointment deleted. Success toast: "Appointment deleted successfully". Removed from calendar.', testData: 'deleteMode: THIS_ONLY', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-SCHED-005', title: 'Cannot change status of past appointment', priority: 'Medium', category: 'Negative', preconditions: 'Past appointment exists', dependencies: 'None', steps: '1. Open appointment drawer for a past-dated appointment\n2. Try to change status dropdown', expectedResult: 'Status dropdown is disabled for past appointments. No status change possible.', testData: 'Appointment date in the past', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-SCHED-006', title: 'Start visit note from appointment drawer', priority: 'Critical', category: 'Positive', preconditions: 'Appointment is checked in', dependencies: 'TC-WF-PROV-SCHED-003', steps: '1. Open appointment drawer for checked-in appointment\n2. Click "Start Visit Note" button\n3. Verify visit note page loads', expectedResult: 'Navigates to /ehr/scheduling/visit-note/{mode}/{id}. Visit note form loads with patient context.', testData: 'Checked-in appointment from SCHED-003', automatable: 'Yes', status: 'Draft' },
  ],
  TRIAGE: [
    { id: 'TC-WF-PROV-TRIAGE-001', title: 'Record vitals with all standard measurements', priority: 'Critical', category: 'Positive', preconditions: 'Patient charting page open, checked-in appointment', dependencies: 'TC-WF-PROV-SCHED-003', steps: '1. Navigate to patient charting > Vitals tab\n2. Click to add vitals\n3. Enter Blood Pressure: 120/80\n4. Enter Heart Rate: 72\n5. Enter Respiration Rate: 16\n6. Enter Oxygen Saturation: 98\n7. Enter Temperature: 98.6\n8. Enter Weight: 170 lb\n9. Enter Height: 5\'10"\n10. Verify BMI auto-calculates\n11. Click Save', expectedResult: 'Vitals saved successfully. BMI auto-calculated (24.4 = Normal, green). Vitals appear in patient chart history.', testData: 'BP: 120/80, HR: 72, RR: 16, SpO2: 98, Temp: 98.6, Weight: 170lb, Height: 5\'10"', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-TRIAGE-002', title: 'Record vitals with clinical notes per measurement', priority: 'High', category: 'Positive', preconditions: 'Patient charting page open', dependencies: 'TC-WF-PROV-SCHED-003', steps: '1. Navigate to Vitals form\n2. Enter Blood Pressure: 140/90\n3. Add BP Note: "Elevated, recheck in 10 min"\n4. Enter remaining vitals\n5. Click Save', expectedResult: 'Vitals and notes saved. Notes visible in vitals history for each measurement.', testData: 'BP: 140/90, bpNote: "Elevated, recheck in 10 min"', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-TRIAGE-003', title: 'Blood pressure validation rejects invalid format', priority: 'Medium', category: 'Negative', preconditions: 'Vitals form open', dependencies: 'TC-WF-PROV-SCHED-003', steps: '1. Enter Blood Pressure: abc/def\n2. Try to submit', expectedResult: 'Validation error. BP must match format "120/80" (digits/digits). Max 6 characters.', testData: 'BP: abc/def', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-TRIAGE-004', title: 'Critical vitals trigger appropriate BMI categorization', priority: 'Critical', category: 'Patient Safety', preconditions: 'Vitals form open', dependencies: 'TC-WF-PROV-SCHED-003', steps: '1. Enter Weight: 250 lb\n2. Enter Height: 5\'5"\n3. Verify BMI auto-calculates\n4. Check BMI color coding', expectedResult: 'BMI calculates to ~41.6 = Obese (Red indicator). BMI category clearly visible to provider.', testData: 'Weight: 250lb, Height: 5\'5"', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-TRIAGE-005', title: 'Save button disabled when form is pristine or invalid', priority: 'Medium', category: 'Negative', preconditions: 'Vitals form open', dependencies: 'TC-WF-PROV-SCHED-003', steps: '1. Open vitals form without entering data\n2. Check Save button state', expectedResult: 'Save button is disabled when form has no changes (isDirty=false) or is invalid.', testData: 'No data entered', automatable: 'Yes', status: 'Draft' },
  ],
  ENC: [
    { id: 'TC-WF-PROV-ENC-001', title: 'Start SOAP note encounter from visit note page', priority: 'Critical', category: 'Positive', preconditions: 'Provider has started visit note from checked-in appointment', dependencies: 'TC-WF-PROV-SCHED-006', steps: '1. On visit note page, select Note Type: SOAP\n2. Select a SOAP Note template from dropdown\n3. Verify SOAP note form loads with template sections', expectedResult: 'SOAP note form loads with Subjective, Objective, Assessment, Plan sections pre-populated from template.', testData: 'noteType: SOAP, template: first available', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-ENC-002', title: 'Start H&P note encounter', priority: 'High', category: 'Positive', preconditions: 'Visit note page open', dependencies: 'TC-WF-PROV-SCHED-006', steps: '1. Select Note Type: H&P\n2. Select H&P Note template\n3. Verify H&P note form loads', expectedResult: 'H&P note form loads with History & Physical sections from template.', testData: 'noteType: complete_hp', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-ENC-003', title: 'Access clinical side panel tabs during encounter', priority: 'High', category: 'Positive', preconditions: 'SOAP note encounter started', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. In visit note view, open side panel\n2. Switch between Clinical, History, Encounter tabs\n3. Verify each tab loads patient data', expectedResult: 'Side panel shows Clinical tab (allergies, meds, vitals), History tab (past medical/surgical/family/social), Encounter tab (current encounter data).', testData: 'N/A', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-ENC-004', title: 'View intake forms from encounter page', priority: 'Medium', category: 'Positive', preconditions: 'Encounter started, patient has submitted intake forms', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Click "Intake(N)" button\n2. Verify popover shows list of forms\n3. Check status chips (Submitted/Not Submitted)\n4. Click on a submitted form', expectedResult: 'Intake popover shows forms with status. Clicking opens QuestionnaireFormViewer modal with form content.', testData: 'Pre-submitted questionnaire', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-ENC-005', title: 'Add lab order from encounter Notes menu', priority: 'High', category: 'Positive', preconditions: 'Encounter started', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Click "Orders" dropdown menu\n2. Select "Lab order"\n3. Verify AddLabOrder modal opens', expectedResult: 'Lab order modal opens within encounter context. Patient and encounter pre-populated.', testData: 'N/A', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-ENC-006', title: 'Add prescription from encounter Rx menu', priority: 'High', category: 'Positive', preconditions: 'Encounter started', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Click "Rx" dropdown menu\n2. Select "Prescription form"\n3. Verify prescription form opens', expectedResult: 'Prescription form opens within encounter context.', testData: 'N/A', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-ENC-007', title: 'Edit encounter button toggles editable mode', priority: 'Medium', category: 'Positive', preconditions: 'Encounter loaded in read-only mode', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Verify encounter loads in non-editable mode\n2. Click "Edit Encounter" button\n3. Verify fields become editable', expectedResult: 'Edit Encounter button toggles isEditable state. Form fields become interactive.', testData: 'N/A', automatable: 'Yes', status: 'Draft' },
  ],
  DIAG: [
    { id: 'TC-WF-PROV-DIAG-001', title: 'Add active diagnosis (ICD-10 code) to patient', priority: 'Critical', category: 'Positive', preconditions: 'Patient charting open, encounter active', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Navigate to Diagnosis tab in patient charting\n2. Click "Add Problem" button\n3. Search for ICD-10 code: J06.9\n4. Select "Acute upper respiratory infection, unspecified"\n5. Set type (Acute/Chronic)\n6. Save', expectedResult: 'Diagnosis added to Active tab. ICD-10 code and description displayed in diagnosis list.', testData: 'ICD-10: J06.9 - Acute upper respiratory infection, unspecified, type: Acute', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-DIAG-002', title: 'Search and filter diagnoses by type (Acute/Chronic)', priority: 'Medium', category: 'Positive', preconditions: 'Patient has active diagnoses of both types', dependencies: 'TC-WF-PROV-DIAG-001', steps: '1. Navigate to Diagnosis tab\n2. Click Filter\n3. Select Type: Acute\n4. Verify only acute diagnoses shown\n5. Change to Type: Chronic\n6. Verify only chronic diagnoses shown', expectedResult: 'Filter correctly shows only diagnoses matching selected type.', testData: 'Filter type: ACUTE, then CHRONIC', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-DIAG-003', title: 'Resolve an active diagnosis', priority: 'High', category: 'Positive', preconditions: 'Active diagnosis exists', dependencies: 'TC-WF-PROV-DIAG-001', steps: '1. Navigate to Diagnosis > Active tab\n2. Find the diagnosis\n3. Mark as resolved\n4. Switch to Resolved tab', expectedResult: 'Diagnosis moved from Active to Resolved tab. Resolved date recorded.', testData: 'Diagnosis from DIAG-001', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-DIAG-004', title: 'Print all diagnoses as PDF', priority: 'Medium', category: 'Positive', preconditions: 'Patient has diagnoses', dependencies: 'TC-WF-PROV-DIAG-001', steps: '1. Navigate to Diagnosis tab\n2. Click "Print All" button\n3. Verify PDF generates', expectedResult: 'PDF generated via generateDiagnosisPdf API. PDF viewer modal opens with diagnosis list.', testData: 'N/A', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-DIAG-005', title: 'Search for diagnosis problem with no results', priority: 'Low', category: 'Edge Case', preconditions: 'Diagnosis tab open', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Type "ZZZNONEXISTENT" in search box\n2. Wait for results', expectedResult: 'No diagnoses found. Empty state displayed.', testData: 'Search: ZZZNONEXISTENT', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-DIAG-006', title: 'Non-provider role cannot add diagnosis', priority: 'Critical', category: 'RBAC', preconditions: 'Logged in as role without create diagnosis permission', dependencies: 'None', steps: '1. Navigate to patient Diagnosis tab\n2. Check if "Add Problem" button is visible', expectedResult: '"Add Problem" button is hidden or disabled for users without create permission.', testData: 'Non-provider role credentials', automatable: 'Yes', status: 'Draft' },
  ],
  RX: [
    { id: 'TC-WF-PROV-RX-001', title: 'Add new medication to active medication list', priority: 'Critical', category: 'Positive', preconditions: 'Patient charting open, encounter active', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Navigate to Medication tab\n2. Click "Add Medication" button\n3. Search for medication\n4. Fill dosage, frequency, route\n5. Save', expectedResult: 'Medication added to Active tab. Medication name, dosage, and frequency displayed.', testData: 'Medication: Amoxicillin 500mg, Frequency: TID, Route: Oral', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-RX-002', title: 'E-Prescribe medication', priority: 'Critical', category: 'Positive', preconditions: 'Patient has active encounter and linked pharmacy', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Navigate to Medication tab\n2. Click "E-Prescribe" button\n3. Fill prescription details\n4. Select pharmacy\n5. Submit e-prescription', expectedResult: 'E-prescription submitted successfully. Medication moves to appropriate status. Pharmacy notification sent.', testData: 'Medication details + linked pharmacy', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-RX-003', title: 'Print selected medications as PDF', priority: 'Medium', category: 'Positive', preconditions: 'Patient has active medications', dependencies: 'TC-WF-PROV-RX-001', steps: '1. Navigate to Medication > Active tab\n2. Select multiple medications via checkboxes\n3. Click "Print" button', expectedResult: 'PDF generated for selected medications. PDF viewer opens with medication list.', testData: 'Select 2+ medications', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-RX-004', title: 'Delete medication from active list', priority: 'High', category: 'Positive', preconditions: 'Active medication exists', dependencies: 'TC-WF-PROV-RX-001', steps: '1. Navigate to Medication > Active tab\n2. Find medication to delete\n3. Click delete action\n4. Confirm deletion', expectedResult: 'Medication deleted. Success message displayed. Removed from active list.', testData: 'Medication from RX-001', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-RX-005', title: 'Drug interaction alert when prescribing conflicting medication', priority: 'Critical', category: 'Patient Safety', preconditions: 'Patient has active medication that conflicts with new prescription', dependencies: 'TC-WF-PROV-RX-001', steps: '1. Patient has active Warfarin\n2. Attempt to prescribe Aspirin\n3. Check for drug interaction alert', expectedResult: 'Drug interaction alert displayed warning about Warfarin-Aspirin interaction. Provider must acknowledge before proceeding.', testData: 'Active: Warfarin, New: Aspirin', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-RX-006', title: 'Switch between Active, Pending, and Past medication tabs', priority: 'Medium', category: 'Positive', preconditions: 'Patient has medications in multiple statuses', dependencies: 'TC-WF-PROV-RX-001', steps: '1. Click Active tab - verify active meds\n2. Click Pending tab - verify pending meds\n3. Click Past tab - verify past meds', expectedResult: 'Each tab shows medications filtered by correct status. Counts accurate.', testData: 'N/A', automatable: 'Yes', status: 'Draft' },
  ],
  LAB: [
    { id: 'TC-WF-PROV-LAB-001', title: 'Create new lab order for patient', priority: 'Critical', category: 'Positive', preconditions: 'Patient charting open, encounter active', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Navigate to Labs tab\n2. Click "Add Lab Order" button\n3. Select lab tests\n4. Set priority and notes\n5. Submit order', expectedResult: 'Lab order created. Appears in Lab Orders tab. Order status: Pending.', testData: 'Lab test: CBC, Priority: Routine', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-LAB-002', title: 'Add lab result for patient', priority: 'High', category: 'Positive', preconditions: 'Patient charting open', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Navigate to Labs > Lab Results tab\n2. Click "Add Lab Result"\n3. Enter lab result data\n4. Save', expectedResult: 'Lab result saved and visible in Lab Results tab.', testData: 'Lab result values', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-LAB-003', title: 'Add Point of Care (POC) lab result', priority: 'High', category: 'Positive', preconditions: 'Patient charting open, POC tests configured', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Navigate to Labs > POC Results tab\n2. Click "Add POC Result"\n3. Select POC test type\n4. Enter result\n5. Save', expectedResult: 'POC result saved and visible in POC Results tab.', testData: 'POC test type and result values', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-LAB-004', title: 'Print all lab orders as PDF', priority: 'Medium', category: 'Positive', preconditions: 'Patient has lab orders', dependencies: 'TC-WF-PROV-LAB-001', steps: '1. Navigate to Labs > Lab Orders tab\n2. Click "Print All" button\n3. Verify PDF generates', expectedResult: 'PDF generated via generateLabOrdersPdf API. PDF viewer opens.', testData: 'N/A', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-LAB-005', title: 'Critical lab value triggers alert', priority: 'Critical', category: 'Patient Safety', preconditions: 'Lab result with critical value entered', dependencies: 'TC-WF-PROV-LAB-002', steps: '1. Add lab result with critical value (e.g., Glucose > 500 mg/dL)\n2. Save result\n3. Check for critical value alert', expectedResult: 'Critical lab value flagged with alert indicator. Provider notified of abnormal result requiring immediate attention.', testData: 'Glucose: 550 mg/dL (critical high)', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-LAB-006', title: 'Non-provider role cannot create lab orders', priority: 'Critical', category: 'RBAC', preconditions: 'Logged in as role without lab order create permission', dependencies: 'None', steps: '1. Navigate to patient Labs tab\n2. Check if "Add Lab Order" button is visible', expectedResult: '"Add Lab Order" button hidden for users without create permission.', testData: 'Non-provider role', automatable: 'Yes', status: 'Draft' },
  ],
  REF: [
    { id: 'TC-WF-PROV-REF-001', title: 'Create outbound specialist referral', priority: 'Critical', category: 'Positive', preconditions: 'Provider logged in, patient exists, contact directory populated', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Navigate to Referrals page\n2. Click "Add Referral" button\n3. Select referral type: Specialist\n4. Select Referred By provider\n5. Select Referred To from contact directory\n6. Fill referral reason and notes\n7. Submit', expectedResult: 'Referral created. Appears in referrals list. Success toast displayed.', testData: 'type: SPECIALIST, referredTo: external specialist', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-REF-002', title: 'Create imaging referral', priority: 'High', category: 'Positive', preconditions: 'Provider logged in, patient exists', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Click "Add Referral"\n2. Select type: Imaging\n3. Fill referral details\n4. Submit', expectedResult: 'Imaging referral created. Type shows as "Imaging" in referrals list.', testData: 'type: IMAGING', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-REF-003', title: 'Download referral as PDF', priority: 'Medium', category: 'Positive', preconditions: 'Referral exists', dependencies: 'TC-WF-PROV-REF-001', steps: '1. Find referral in list\n2. Click Download PDF action\n3. Verify PDF generates', expectedResult: 'Referral PDF generated via generateReferralPdf. PDF viewer opens.', testData: 'Referral from REF-001', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-REF-004', title: 'Delete referral with confirmation dialog', priority: 'High', category: 'Positive', preconditions: 'Referral exists, provider has delete permission', dependencies: 'TC-WF-PROV-REF-001', steps: '1. Find referral in list\n2. Click Delete action\n3. Confirmation dialog: "Are you sure you want to delete this referral?"\n4. Click Delete', expectedResult: 'Referral deleted. Success toast: "Referral deleted successfully". Removed from list.', testData: 'Referral from REF-001', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-REF-005', title: 'Filter referrals by type and date range', priority: 'Medium', category: 'Positive', preconditions: 'Multiple referrals exist', dependencies: 'TC-WF-PROV-REF-001', steps: '1. Click Filter button\n2. Set Type: Specialist\n3. Set date range: last 30 days\n4. Apply filter', expectedResult: 'Only specialist referrals within date range displayed.', testData: 'type: specialist, dateRange: last 30 days', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-REF-006', title: 'Send referral via email', priority: 'Medium', category: 'Positive', preconditions: 'Referral exists', dependencies: 'TC-WF-PROV-REF-001', steps: '1. Find referral in list\n2. Click Send Email action\n3. Fill email dialog\n4. Send', expectedResult: 'Email sent with referral details. Success confirmation displayed.', testData: 'Recipient email', automatable: 'Yes', status: 'Draft' },
  ],
  SIGN: [
    { id: 'TC-WF-PROV-SIGN-001', title: 'Sign completed SOAP note encounter', priority: 'Critical', category: 'Positive', preconditions: 'Encounter has SOAP note with diagnosis and CPT codes', dependencies: 'TC-WF-PROV-DIAG-001', steps: '1. Navigate to encounter summary\n2. Review all sections (Subjective, Objective, Assessment, Plan)\n3. Verify diagnoses and CPT codes present\n4. Sign the encounter', expectedResult: 'Encounter signed successfully. Status changes to Signed. Encounter becomes read-only. Appears in signed visits.', testData: 'Encounter with diagnosis J06.9 and CPT 99213', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-SIGN-002', title: 'Download signed encounter summary as PDF', priority: 'High', category: 'Positive', preconditions: 'Signed encounter exists', dependencies: 'TC-WF-PROV-SIGN-001', steps: '1. Navigate to encounter summary\n2. Click "Download" button\n3. Verify PDF generates', expectedResult: 'PDF generated via generateSoapNotePdf. PDF viewer modal opens with complete encounter documentation.', testData: 'Signed encounter from SIGN-001', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-SIGN-003', title: 'Amend a signed encounter', priority: 'High', category: 'Positive', preconditions: 'Signed encounter exists', dependencies: 'TC-WF-PROV-SIGN-001', steps: '1. Navigate to signed encounter summary\n2. Click "Amend" button\n3. Make amendment to note\n4. Save amendment', expectedResult: 'Amendment added to encounter with timestamp. Original content preserved with amendment clearly marked.', testData: 'Amendment text', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-SIGN-004', title: 'Cannot sign encounter without diagnosis', priority: 'Critical', category: 'Data Integrity', preconditions: 'Encounter exists without diagnosis or CPT codes', dependencies: 'TC-WF-PROV-ENC-001', steps: '1. Create encounter without adding diagnosis\n2. Attempt to sign encounter', expectedResult: 'Signing blocked. Error/warning indicates diagnosis and CPT codes are required before signing.', testData: 'Encounter without diagnosis', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-SIGN-005', title: 'Share signed encounter summary', priority: 'Medium', category: 'Positive', preconditions: 'Signed encounter exists', dependencies: 'TC-WF-PROV-SIGN-001', steps: '1. Navigate to signed encounter summary\n2. Click "Share" button\n3. Select sharing method\n4. Confirm share', expectedResult: 'Encounter summary shared via selected method. Confirmation displayed.', testData: 'Share method', automatable: 'Yes', status: 'Draft' },
    { id: 'TC-WF-PROV-SIGN-006', title: 'Breadcrumb navigation from encounter summary back to scheduling', priority: 'Low', category: 'Positive', preconditions: 'Encounter summary page open', dependencies: 'TC-WF-PROV-SIGN-001', steps: '1. On encounter summary page\n2. Click "Signed Visits" breadcrumb link', expectedResult: 'Navigates back to /ehr/scheduling. Scheduling page loads.', testData: 'N/A', automatable: 'Yes', status: 'Draft' },
  ],
};

// ── Count metrics ──────────────────────────────────────────────────────────
let totalTC = 0, critical = 0, high = 0, medium = 0, low = 0;
for (const step of Object.keys(testCases)) {
  for (const tc of testCases[step]) {
    totalTC++;
    if (tc.priority === 'Critical') critical++;
    else if (tc.priority === 'High') high++;
    else if (tc.priority === 'Medium') medium++;
    else if (tc.priority === 'Low') low++;
  }
}

// ── Build XLSX ──────────────────────────────────────────────────────────────
const workbook = XLSX.utils.book_new();

// Summary sheet
const summaryData = [
  ['Field', 'Value'],
  ['Role', 'Provider'],
  ['Generated Date', date],
  ['Total Test Cases', totalTC],
  ['Critical', critical],
  ['High', high],
  ['Medium', medium],
  ['Low', low],
  ['Workflow Steps', workflowSteps.length],
  ['Target Frontend', 'frontend-portal/'],
  ['Target Backend', 'ehr-service/'],
  ['Dependency Chain', 'Login → Dashboard → Patient → Appointment → Check-in → Triage → Encounter → Diagnosis/CPT → Rx → Labs → Referral → Sign'],
];
const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
summarySheet['!cols'] = [{ wch: 20 }, { wch: 80 }];
XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

// Workflow Steps sheet
const stepsHeaders = ['Step #', 'Step Name', 'Page', 'Depends On', 'Level', 'UI or API'];
const stepsData = [stepsHeaders, ...workflowSteps.map(s => [s.step, s.name, s.page, s.dependsOn, s.level, s.uiOrApi])];
const stepsSheet = XLSX.utils.aoa_to_sheet(stepsData);
stepsSheet['!cols'] = [{ wch: 8 }, { wch: 25 }, { wch: 40 }, { wch: 40 }, { wch: 8 }, { wch: 10 }];
XLSX.utils.book_append_sheet(workbook, stepsSheet, 'Workflow Steps');

// Per-step test case sheets
const tcHeaders = ['TC ID', 'Title', 'Priority', 'Category', 'Preconditions', 'Dependencies', 'Steps', 'Expected Result', 'Test Data', 'Automatable', 'Status'];
for (const ws of workflowSteps) {
  const tcs = testCases[ws.abbr] || [];
  if (tcs.length === 0) continue;
  const sheetData = [tcHeaders, ...tcs.map(tc => [
    tc.id, tc.title, tc.priority, tc.category, tc.preconditions, tc.dependencies,
    tc.steps, tc.expectedResult, tc.testData, tc.automatable, tc.status,
  ])];
  const sheet = XLSX.utils.aoa_to_sheet(sheetData);
  sheet['!cols'] = [
    { wch: 25 }, { wch: 55 }, { wch: 10 }, { wch: 16 }, { wch: 50 },
    { wch: 30 }, { wch: 80 }, { wch: 60 }, { wch: 45 }, { wch: 12 }, { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(workbook, sheet, ws.abbr);
}

XLSX.writeFile(workbook, xlsxPath);
console.log(`XLSX written: ${xlsxPath}`);

// ── Build Markdown ──────────────────────────────────────────────────────────
let md = `# Workflow Test Cases — Provider\n\n`;
md += `**Generated:** ${date}  \n`;
md += `**Role:** Provider  \n`;
md += `**Target Frontend:** frontend-portal/  \n`;
md += `**Target Backend:** ehr-service/  \n`;
md += `**Total Test Cases:** ${totalTC} (Critical: ${critical}, High: ${high}, Medium: ${medium}, Low: ${low})  \n`;
md += `**Workflow:** Login → Dashboard → Patient Registration → Patient List → Scheduling → Triage → Encounter (SOAP) → Diagnoses → Medications → Lab Orders → Referrals → Sign Encounter\n\n`;
md += `---\n\n`;

md += `## Workflow Steps\n\n`;
md += `| Step # | Step Name | Page | Depends On | Level | UI/API |\n`;
md += `|--------|-----------|------|-----------|-------|--------|\n`;
for (const s of workflowSteps) {
  md += `| ${s.step} | ${s.name} | ${s.page} | ${s.dependsOn} | ${s.level} | ${s.uiOrApi} |\n`;
}
md += `\n---\n\n`;

for (const ws of workflowSteps) {
  const tcs = testCases[ws.abbr] || [];
  if (tcs.length === 0) continue;
  md += `## Step ${ws.step}: ${ws.name}\n\n`;
  md += `| TC ID | Title | Priority | Category |\n`;
  md += `|-------|-------|----------|----------|\n`;
  for (const tc of tcs) {
    md += `| ${tc.id} | ${tc.title} | ${tc.priority} | ${tc.category} |\n`;
  }
  md += `\n`;
  for (const tc of tcs) {
    md += `### ${tc.id}: ${tc.title}\n\n`;
    md += `- **Priority:** ${tc.priority}\n`;
    md += `- **Category:** ${tc.category}\n`;
    md += `- **Preconditions:** ${tc.preconditions}\n`;
    md += `- **Dependencies:** ${tc.dependencies}\n`;
    md += `- **Steps:**\n${tc.steps.split('\n').map(s => `  ${s}`).join('\n')}\n`;
    md += `- **Expected Result:** ${tc.expectedResult}\n`;
    md += `- **Test Data:** ${tc.testData}\n`;
    md += `- **Automatable:** ${tc.automatable}\n\n`;
  }
  md += `---\n\n`;
}

fs.writeFileSync(mdPath, md, 'utf-8');
console.log(`Markdown written: ${mdPath}`);
