# US Healthcare Domain Knowledge

> **This is a shared reference file.** All QA agents in this project MUST read and internalize this domain knowledge before performing any task. It ensures every agent understands US healthcare workflows, terminology, compliance requirements, and EHR-specific patterns.

---

## 1. Application Context

This framework targets **Electronic Health Records (EHR) / Electronic Medical Records (EMR)** systems built for US healthcare providers. These applications manage the complete clinical, administrative, and financial lifecycle of patient care in compliance with US federal and state regulations.

**Note:** The tech stack and specific modules vary per project. Agents should discover the actual tech stack by reading the project's source code. The workflows and domain knowledge below apply to any US healthcare EHR/EMR system.

---

## 2. US Healthcare Regulatory & Compliance Framework

### HIPAA (Health Insurance Portability and Accountability Act)
- **PHI (Protected Health Information):** Any individually identifiable health information — name, DOB, SSN, MRN, diagnoses, treatment records, insurance IDs
- **Minimum Necessary Rule:** Only access/disclose the minimum PHI needed for the task
- **Audit Logging:** Every access to PHI must be logged (who, what, when, from where)
- **Breach Notification:** Breaches affecting 500+ individuals must be reported to HHS within 60 days
- **BAA (Business Associate Agreement):** Required for any third-party handling PHI
- **Testing implication:** NEVER use real patient data in test environments. All test PHI must be synthetic.

### CMS & Federal Programs
- **Medicare:** Federal health insurance for 65+ and disabled (Parts A/B/C/D)
- **Medicaid:** Federal-state program for low-income individuals (rules vary by state)
- **MIPS (Merit-based Incentive Payment System):** Quality reporting program under MACRA
- **Meaningful Use / Promoting Interoperability:** CMS program requiring certified EHR usage
- **21st Century Cures Act:** Information blocking rules — patients must have access to their records

### Coding Standards (US-Specific)
| Code Set | Purpose | Example | Maintained By |
|----------|---------|---------|---------------|
| **ICD-10-CM** | Diagnosis codes | J06.9 (Acute URI), E11.9 (Type 2 DM), I10 (Hypertension) | CMS/NCHS |
| **ICD-10-PCS** | Inpatient procedure codes | 0DBN0ZZ (Excision of sigmoid colon) | CMS |
| **CPT** | Outpatient procedure/service codes | 99213 (Office visit, established), 99214 (Office visit, detailed) | AMA |
| **HCPCS Level II** | Supplies, equipment, non-physician services | J0290 (Ampicillin injection) | CMS |
| **NDC** | Drug identification (11-digit) | 00069-3150-83 (Lipitor 10mg) | FDA |
| **LOINC** | Lab test/observation codes | 2160-0 (Creatinine, serum) | Regenstrief Institute |
| **SNOMED CT** | Clinical terminology | 73211009 (Diabetes mellitus) | NLM |
| **NPI** | Provider identification (10-digit) | 1234567890 | CMS/NPPES |
| **DEA** | Controlled substance prescribing authority | AB1234567 | DEA |
| **Tax ID / EIN** | Provider/practice tax identification | 12-3456789 | IRS |

### US Insurance Model
| Payer Type | Examples | Key Characteristics |
|-----------|---------|---------------------|
| **Commercial** | UnitedHealthcare, Aetna, Blue Cross Blue Shield, Cigna, Humana | Employer-sponsored or individual market plans |
| **Medicare** | Medicare Parts A, B, C (Advantage), D | Federal, 65+, CMS-administered |
| **Medicaid** | State-specific (Medi-Cal, Medicaid NY, etc.) | Federal-state, income-based eligibility |
| **Tricare** | Tricare Prime, Select, For Life | Military/veteran healthcare |
| **Workers' Comp** | State-specific carriers | Employer liability for work injuries |
| **Self-Pay** | Cash pay, uninsured | No insurance, patient pays directly |

### Insurance Terminology
- **Subscriber:** Primary insurance holder (may differ from patient — e.g., parent for child)
- **Group Number:** Employer group plan ID
- **Policy/Member ID:** Unique insurance member identifier
- **Copay:** Fixed amount patient pays per visit (e.g., $30 for PCP, $50 for specialist)
- **Deductible:** Annual amount patient pays before insurance covers (e.g., $1,500/year)
- **Coinsurance:** Percentage patient pays after deductible (e.g., 20% of allowed amount)
- **Prior Authorization (PA):** Insurance pre-approval required for certain services/meds
- **EOB (Explanation of Benefits):** Insurance statement showing what was covered and patient responsibility
- **ERA (Electronic Remittance Advice):** Electronic version of EOB sent to provider

---

## 3. Common EHR Module Map & Healthcare Workflows

### Module 1: Auth & Security
**Healthcare context:** HIPAA requires strong authentication, role-based access, session timeouts, and audit trails.

| Concept | Details |
|---------|---------|
| User roles | Physician (MD/DO), Nurse Practitioner (NP), Physician Assistant (PA), Registered Nurse (RN), Medical Assistant (MA), Front Desk, Billing Staff, Practice Admin, Super Admin |
| RBAC | Providers see clinical data; billing staff sees financial data; front desk sees scheduling + demographics; admins manage users/settings |
| Session timeout | HIPAA recommends auto-logout after 15-20 minutes of inactivity |
| Password policy | Minimum 8 chars, complexity rules, expiration (per organization policy) |
| MFA | Required for remote access per HIPAA Security Rule best practices |
| Audit log | Every login, logout, PHI access, and data modification logged |

**Key workflows:**
- Register → Verify Email → Login → Dashboard
- Forgot Password → Email OTP → Verify OTP → Reset Password → Login
- Admin creates user → Assigns role → User activates account

### Module 2: Patient Management (Onboarding)
**Healthcare context:** Patient onboarding is the foundation of all clinical workflows. Incomplete patient data blocks scheduling, billing, and clinical documentation.

| Data Category | Required Fields | US-Specific Format |
|--------------|----------------|-------------------|
| **Demographics** | First name, Last name, DOB, Gender, SSN (optional) | SSN: XXX-XX-XXXX, DOB: MM/DD/YYYY |
| **Contact** | Address, City, State, ZIP, Phone, Email | ZIP: 5-digit or ZIP+4, Phone: (XXX) XXX-XXXX |
| **Emergency Contact** | Name, Relationship, Phone | Same phone format |
| **Insurance (Primary)** | Payer name, Member ID, Group #, Subscriber name/DOB/relationship | Member ID format varies by payer |
| **Insurance (Secondary)** | Same as primary (optional) | Coordination of benefits applies |
| **Preferred Pharmacy** | Pharmacy name, NPI, address | For e-prescribing integration |
| **PCP (Primary Care Provider)** | Provider name, NPI | 10-digit NPI |
| **Consent** | HIPAA Notice of Privacy Practices acknowledgment, Treatment consent | Required before first visit |
| **Race/Ethnicity** | OMB categories (required for Meaningful Use reporting) | White, Black/African American, Asian, etc. |
| **Preferred Language** | Language + interpreter needed flag | Required for limited-English-proficiency patients |

**Key workflows:**
- New Patient Registration → Demographics → Insurance → Consent → Assign PCP
- Search Patient → View Profile → Edit Demographics → Save
- Import/Merge duplicate patient records

### Module 3: Scheduling & Appointments
**Healthcare context:** Scheduling connects patients to providers with specific visit types, durations, and resource allocation.

| Concept | Details |
|---------|---------|
| **Appointment types** | New Patient, Follow-Up, Annual Physical/Wellness, Urgent/Sick Visit, Telehealth, Procedure, Consultation, Pre-Op, Post-Op |
| **Visit durations** | New patient: 30-60 min, Follow-up: 15-20 min, Physical: 30-45 min, Urgent: 15 min |
| **Provider schedule** | Working hours, lunch blocks, vacation, available slots per day |
| **Check-in** | Patient arrives → Verify demographics → Collect copay → Update insurance → Move to exam room |
| **Check-out** | Schedule follow-up → Collect remaining balance → Print after-visit summary |
| **Status flow** | Scheduled → Confirmed → Checked-In → In-Progress → Completed → Checked-Out / No-Show / Cancelled |
| **Waitlist** | Patients waiting for cancelled slot openings |
| **Recurring** | Weekly/monthly recurring appointments (e.g., therapy sessions) |

**Key workflows:**
- Search Patient → Select Provider → Pick Date/Time → Select Visit Type → Confirm → Appointment Created
- Patient Arrives → Check-In → Verify Info → Collect Copay → Ready for Provider
- Appointment → No-Show → Auto-flag → Reschedule notification

### Module 4: Clinical Encounters
**Healthcare context:** The encounter is the core clinical event. It produces the medical record and drives billing (every billable service needs a documented encounter).

| Phase | Components | Details |
|-------|-----------|---------|
| **Triage** | Chief Complaint, Vitals | CC: "sore throat x 3 days"; Vitals: BP, HR, Temp, RR, O2 Sat, Weight, Height, BMI |
| **History** | HPI, PMH, Family Hx, Social Hx, Allergies, Medications | HPI follows OLDCARTS: Onset, Location, Duration, Character, Aggravating, Relieving, Timing, Severity |
| **Review of Systems (ROS)** | 14 organ systems | Constitutional, HEENT, Cardiovascular, Respiratory, GI, GU, MSK, Skin, Neuro, Psych, Endo, Heme/Lymph, Allergy/Immuno, Eyes |
| **Physical Exam** | System-by-system findings | Normal/Abnormal per system |
| **Assessment** | ICD-10-CM diagnosis codes | Primary + secondary diagnoses |
| **Plan** | Orders, prescriptions, referrals, follow-up | What to do about each diagnosis |
| **SOAP Note** | Subjective, Objective, Assessment, Plan | Structured clinical documentation format |
| **Sign & Close** | Provider electronic signature | Locks the encounter, makes it billable |

**Vital Signs Normal Ranges (Adults):**
| Vital | Normal Range | Unit |
|-------|-------------|------|
| Blood Pressure (Systolic) | 90-120 | mmHg |
| Blood Pressure (Diastolic) | 60-80 | mmHg |
| Heart Rate | 60-100 | bpm |
| Temperature | 97.8-99.1 | °F |
| Respiratory Rate | 12-20 | breaths/min |
| Oxygen Saturation (SpO2) | 95-100 | % |
| Weight | Varies | lbs |
| Height | Varies | ft/in |
| BMI | 18.5-24.9 | kg/m² |

**Key workflows:**
- Start Encounter → Triage (CC + Vitals) → History → ROS → Exam → Assessment → Plan → SOAP Note → Sign → Close
- Encounter generates: Progress note, orders, prescriptions, referrals, billing charges

### Module 5: Prescriptions (e-Prescribing)
**Healthcare context:** US e-prescribing is regulated by DEA (EPCS for controlled substances) and Surescripts network.

| Concept | Details |
|---------|---------|
| **Prescription fields** | Medication name, Strength, Form (tablet/capsule/liquid), Dosage, Frequency, Route, Quantity, Days Supply, Refills, Pharmacy |
| **Controlled substances** | Schedule II-V drugs require EPCS (Electronic Prescribing for Controlled Substances) with 2FA |
| **Drug interactions** | System must check drug-drug, drug-allergy, and drug-diagnosis interactions |
| **Formulary check** | Verify medication is covered by patient's insurance formulary |
| **DAW (Dispense As Written)** | Brand name required vs. generic substitution allowed |
| **Prior authorization** | Some meds require insurance pre-approval |

**Common test medications:**
| Medication | Strength | Use | Schedule |
|-----------|----------|-----|----------|
| Amoxicillin | 500mg capsule | Antibiotic | Non-controlled |
| Metformin | 500mg tablet | Type 2 Diabetes | Non-controlled |
| Lisinopril | 10mg tablet | Hypertension | Non-controlled |
| Atorvastatin | 20mg tablet | Cholesterol | Non-controlled |
| Hydrocodone/APAP | 5/325mg | Pain | Schedule II |
| Alprazolam | 0.5mg | Anxiety | Schedule IV |

### Module 6: Lab Orders
**Healthcare context:** Lab orders use LOINC codes for tests and CPT codes for billing.

| Concept | Details |
|---------|---------|
| **Order fields** | Test name, LOINC code, CPT code, Ordering provider, Priority (STAT/Routine), Specimen type, Clinical indication (ICD-10) |
| **Common panels** | CBC, CMP, BMP, Lipid Panel, TSH, HbA1c, UA |
| **Result status** | Ordered → Collected → Sent → Resulted → Reviewed → Acknowledged |
| **Critical values** | Abnormal results that need immediate provider notification (e.g., Potassium < 3.0 or > 6.0) |
| **Interface** | HL7 v2.x messages or FHIR resources for lab integration |

### Module 7: Telehealth
**Healthcare context:** Post-COVID telehealth in the US is governed by state licensing laws, CMS telehealth waivers, and informed consent requirements.

| Concept | Details |
|---------|---------|
| **Consent** | Written or verbal informed consent for telehealth required (state-specific) |
| **Licensing** | Provider must be licensed in the state where the PATIENT is located |
| **CPT modifiers** | Modifier -95 (synchronous telehealth), Place of Service 02 (telehealth) |
| **Platform** | HIPAA-compliant video (encrypted, BAA with vendor) |
| **Documentation** | Must document patient location, consent obtained, technology used |
| **Billing** | Telehealth parity laws vary by state; Medicare covers specific service codes |

**Key workflows:**
- Schedule Telehealth → Send Video Link → Patient Joins → Consent → Video Session → Document Encounter → Post-Visit Summary → Bill with Telehealth Modifiers

### Module 8: Task Management
**Healthcare context:** Clinical tasks ensure care coordination — nothing falls through the cracks in patient follow-up.

| Task Type | Examples |
|-----------|---------|
| **Clinical** | Review lab results, Follow up on referral, Call patient with results, Medication reconciliation |
| **Administrative** | Prior authorization request, Insurance verification, Medical records request, Prescription refill approval |
| **Care Coordination** | Schedule specialist appointment, Coordinate home health, Arrange DME (Durable Medical Equipment) |
| **Compliance** | Complete annual wellness visit documentation, Submit quality measures, Chart deficiency follow-up |

**Task fields:** Title, Type, Priority (Urgent/High/Medium/Low), Assigned To, Patient (linked), Due Date, Category, Status, Notes

### Module 9: Messaging
**Healthcare context:** HIPAA-compliant secure messaging between providers and patients. Different from personal email — PHI is allowed in the system.

| Message Type | Details |
|-------------|---------|
| **Provider-to-Patient** | Test results, appointment reminders, care instructions, medication guidance |
| **Provider-to-Provider** | Consult requests, care coordination, case discussions |
| **System notifications** | Appointment confirmations, prescription ready, lab results available |
| **Patient portal messages** | Patient-initiated questions, refill requests, appointment requests |

### Module 10: Billing & Revenue Cycle
**Healthcare context:** Revenue Cycle Management (RCM) is how healthcare providers get paid. Every clinical encounter drives the billing workflow.

| Phase | Details |
|-------|---------|
| **Charge Capture** | Map encounter services to CPT codes + ICD-10 diagnoses |
| **Claim Creation** | Generate CMS-1500 (professional) or UB-04 (institutional) claim form |
| **Claim Scrubbing** | Validate codes, check for missing info, verify insurance eligibility |
| **Submission** | Submit electronically via clearinghouse (e.g., Availity, Change Healthcare) |
| **Adjudication** | Payer processes claim → Paid, Denied, or Partially Paid |
| **ERA/EOB** | Receive remittance advice with payment details |
| **Payment Posting** | Post insurance payment + patient responsibility |
| **Patient Billing** | Send statement for remaining balance (copay, deductible, coinsurance) |
| **Collections** | Follow up on unpaid patient balances |
| **Denial Management** | Appeal denied claims with supporting documentation |

**Key billing terms:**
- **Superbill:** Encounter summary with diagnosis + procedure codes for billing
- **Allowed Amount:** Maximum amount the payer will pay for a service
- **Write-Off:** Amount the provider agrees not to collect (per contract)
- **Aging Report:** Outstanding claims/balances grouped by 30/60/90/120+ days

### Module 11: Referrals
**Healthcare context:** Referrals connect PCPs to specialists. Many insurance plans (especially HMOs) require referral authorization.

| Field | Details |
|-------|---------|
| **Referring Provider** | PCP or ordering provider (NPI required) |
| **Specialist** | Name, specialty, NPI, practice |
| **Reason** | Clinical indication / diagnosis (ICD-10) |
| **Priority** | Routine, Urgent, Emergent |
| **Authorization** | Insurance referral auth number (if required) |
| **Status flow** | Created → Submitted → Authorized → Scheduled → Completed → Report Received |
| **Specialist report** | Consultation note sent back to referring provider |

### Module 12: Reports & Analytics
**Healthcare context:** Healthcare reporting serves clinical quality, financial performance, and regulatory compliance.

| Report Category | Examples |
|----------------|---------|
| **Clinical** | Patient panel size, Encounter volume, Open encounters (unsigned), Overdue preventive care |
| **Financial** | Revenue by provider/period, A/R aging, Collection rate, Denial rate, CPT code frequency |
| **Quality Measures** | HEDIS measures, MIPS quality scores, Preventive screening rates (mammography, colonoscopy, A1c) |
| **Operational** | No-show rate, Average wait time, Appointment utilization, Provider productivity (RVUs) |
| **Compliance** | Audit log reports, PHI access reports, Consent tracking |

### Module 13: AI Scribe
**Healthcare context:** AI-assisted clinical documentation generates SOAP notes from provider-patient conversations, reducing documentation burden.

| Concept | Details |
|---------|---------|
| **Input** | Audio recording of provider-patient encounter |
| **Output** | Structured SOAP note (Subjective, Objective, Assessment, Plan) |
| **Medical terminology** | Must accurately transcribe medical terms, drug names, anatomy, diagnoses |
| **ICD/CPT suggestion** | AI may suggest diagnosis and procedure codes based on conversation |
| **Provider review** | Provider MUST review and sign AI-generated notes (AI assists, doesn't replace) |
| **PHI handling** | Audio and transcripts are PHI — must be encrypted and access-controlled |

### Module 14: Settings & Admin
**Healthcare context:** Practice configuration includes provider credentials, facility info, payer contracts, and system settings.

| Setting | Details |
|---------|---------|
| **Practice Info** | Practice name, NPI (organizational), Tax ID/EIN, address, phone, fax |
| **Provider Setup** | Provider name, NPI (individual), DEA number, specialty, license #, state |
| **Fee Schedule** | CPT code → charge amount mapping (varies by payer contract) |
| **Insurance/Payer Setup** | Payer names, payer IDs, contract terms, ERA enrollment |
| **Appointment Types** | Type name, default duration, color, associated CPT codes |
| **User Management** | Create users, assign roles, activate/deactivate, reset passwords |
| **System Config** | Session timeout, password policy, notification preferences, integrations |

---

## 4. Healthcare Test Data Guidelines (US-Specific)

### Safe Test Data Rules
- **NEVER use real patient data** — all PHI must be synthetic
- **Patient names:** Use obviously fake but realistic names (e.g., "Jane TestPatient QA-12345")
- **SSN:** Use 000-XX-XXXX or 9XX-XX-XXXX range (IRS reserved for testing)
- **DOB:** Vary ages — pediatric (0-17), adult (18-64), geriatric (65+) to test age-dependent logic
- **Phone:** Use (555) XXX-XXXX range (reserved for fictional use)
- **Address:** Use real city/state/ZIP combinations but fake street addresses
- **Insurance:** Use test payer IDs, never real insurance member IDs
- **NPI:** Use 10-digit numbers starting with 1 (validate check digit if needed)
- **DEA:** Use format AB1234567 (2 letters + 7 digits)

### Common Test Diagnoses (ICD-10-CM)
| Code | Description | Category |
|------|------------|----------|
| J06.9 | Acute upper respiratory infection | Common illness |
| E11.9 | Type 2 diabetes mellitus without complications | Chronic disease |
| I10 | Essential (primary) hypertension | Chronic disease |
| M54.5 | Low back pain | Musculoskeletal |
| F41.1 | Generalized anxiety disorder | Mental health |
| K21.0 | GERD with esophagitis | GI |
| J45.20 | Mild intermittent asthma, uncomplicated | Respiratory |
| E78.5 | Hyperlipidemia, unspecified | Metabolic |
| Z00.00 | Encounter for general adult medical exam | Preventive |
| Z23 | Encounter for immunization | Preventive |

### Common Test Procedures (CPT)
| Code | Description | Typical Use |
|------|------------|-------------|
| 99213 | Office visit, established patient, low complexity | Follow-up visit |
| 99214 | Office visit, established patient, moderate complexity | Detailed follow-up |
| 99215 | Office visit, established patient, high complexity | Complex visit |
| 99203 | Office visit, new patient, low complexity | New patient |
| 99204 | Office visit, new patient, moderate complexity | Detailed new patient |
| 99395 | Preventive visit, established, 18-39 | Annual physical |
| 99396 | Preventive visit, established, 40-64 | Annual physical |
| 36415 | Venipuncture (blood draw) | Lab collection |
| 71046 | Chest X-ray, 2 views | Diagnostic imaging |
| 99441 | Telephone E/M, 5-10 min | Telehealth |

### Common Test Medications
| Medication | Strength | Form | Sig (Directions) | Days | Refills |
|-----------|----------|------|-------------------|------|---------|
| Amoxicillin | 500mg | Capsule | 1 cap PO TID x 10 days | 10 | 0 |
| Metformin | 500mg | Tablet | 1 tab PO BID with meals | 30 | 3 |
| Lisinopril | 10mg | Tablet | 1 tab PO daily | 30 | 5 |
| Atorvastatin | 20mg | Tablet | 1 tab PO QHS | 30 | 5 |
| Omeprazole | 20mg | Capsule | 1 cap PO daily AC | 30 | 2 |
| Albuterol | 90mcg | Inhaler | 2 puffs INH Q4-6H PRN | 30 | 1 |

### Prescription Abbreviations (Sig Codes)
| Abbreviation | Meaning |
|-------------|---------|
| PO | By mouth (per os) |
| BID | Twice daily |
| TID | Three times daily |
| QID | Four times daily |
| QD / Daily | Once daily |
| QHS | At bedtime |
| PRN | As needed |
| AC | Before meals |
| PC | After meals |
| INH | Inhaled |
| IM | Intramuscular |
| IV | Intravenous |
| SQ / SubQ | Subcutaneous |

---

## 5. End-to-End Healthcare Workflow Patterns

These are the critical user journeys through the EHR system that every agent must understand:

### Workflow 1: Patient Onboarding
```
Register Account → Login → Navigate to Patients → Create New Patient →
Enter Demographics (name, DOB, gender, SSN, address, phone) →
Add Insurance (payer, member ID, group #, subscriber info) →
Record Consent (HIPAA NPP acknowledgment) →
Assign PCP → Save → Patient appears in patient list
```

### Workflow 2: Appointment Lifecycle
```
Search Patient → Open Scheduling → Select Provider → Select Date/Slot →
Choose Visit Type (new/follow-up/telehealth) → Confirm Appointment →
[Day of Visit] Patient Arrives → Check-In → Verify Demographics →
Collect Copay → Mark as Checked-In → Provider sees in queue →
[After Visit] Schedule Follow-Up → Collect Balance → Check-Out
```

### Workflow 3: Clinical Encounter (Office Visit)
```
Start Encounter for Patient → Enter Chief Complaint →
Record Vitals (BP, HR, Temp, RR, O2, Weight, Height) →
Document HPI → Review of Systems → Physical Exam →
Assessment: Add ICD-10 Diagnoses →
Plan: Add Orders (labs, imaging) + Prescriptions + Referrals + Follow-Up →
Generate SOAP Note → Provider Signs → Encounter Closed →
[Auto] Charges captured for billing
```

### Workflow 4: Prescription Flow
```
During Encounter → Add Medication → Select Drug + Strength + Form →
Enter Sig (directions) + Quantity + Refills →
Select Pharmacy → Check Drug Interactions → Check Formulary →
[If controlled substance] Complete EPCS 2FA →
Submit e-Prescription → Pharmacy receives order →
[Later] Patient requests refill → Provider approves/denies
```

### Workflow 5: Lab Order Flow
```
During Encounter → Add Lab Order → Select Tests (CBC, CMP, etc.) →
Enter Clinical Indication (ICD-10) → Set Priority (Routine/STAT) →
Submit Order → [Lab draws specimen] →
Results interface back → Review Results → Flag Abnormals →
Acknowledge Results → Notify Patient
```

### Workflow 6: Referral Flow
```
During/After Encounter → Create Referral → Select Specialist + Specialty →
Enter Reason (diagnosis) → Set Priority (Routine/Urgent) →
[If HMO] Submit for Authorization → Auth Approved/Denied →
Specialist Schedules Patient → Specialist Visit Completed →
Consultation Note Sent Back → Referring Provider Reviews
```

### Workflow 7: Billing & Claims Flow
```
Encounter Signed → Charges Auto-Captured (CPT + ICD-10) →
Review Superbill → Submit Claim to Clearinghouse →
Payer Adjudicates → ERA Received →
Post Insurance Payment → Calculate Patient Responsibility →
Generate Patient Statement → Patient Pays → Close Account
```

### Workflow 8: Telehealth Visit
```
Schedule Telehealth Appointment → System Sends Video Link to Patient →
Patient Joins → Obtain Informed Consent → Start Video Session →
Conduct Visit (history, exam as possible) → Document Encounter →
Apply Telehealth Modifier (-95) + POS 02 → Generate Post-Visit Summary →
Sign Encounter → Bill with Telehealth Codes
```

---

## 6. Healthcare-Specific Testing Considerations

### Patient Safety Critical Areas (Test Thoroughly)
1. **Drug interaction alerts** — Must fire and display correctly
2. **Allergy checking** — Must prevent prescribing known allergens
3. **Critical lab value notifications** — Must alert provider immediately
4. **Controlled substance prescribing** — Must enforce EPCS 2FA
5. **Encounter signing** — Must lock record and prevent unauthorized edits
6. **Access control** — MA cannot sign encounters, billing cannot view clinical notes (per config)

### Data Integrity Checks
- Patient MRN (Medical Record Number) must be unique
- Duplicate patient detection (same name + DOB + SSN)
- Insurance eligibility must be verified before claim submission
- Encounter cannot be billed without provider signature
- Prescription requires valid DEA number for controlled substances

### Compliance Testing
- Session timeout enforced after configured idle period
- PHI access logged in audit trail
- Failed login attempts tracked and account locked after threshold
- Password complexity and expiration enforced
- Role-based access prevents unauthorized data viewing

### Edge Cases Unique to Healthcare
- Patient with no insurance (self-pay flow)
- Patient with multiple insurance (coordination of benefits)
- Pediatric patient (guardian/parent as responsible party)
- Deceased patient (record should be locked for clinical edits but viewable)
- Provider covering for another provider (proxy/delegate access)
- Same-day multiple encounters for one patient
- Backdated encounters (documenting after the fact)
- Encounter addendum (adding to a signed note)
- Medication discontinuation during reconciliation
- Lab order cancellation after specimen collected
