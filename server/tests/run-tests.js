/**
 * CareFlow AI Automated Acceptance & Integration Test Suite
 * Tests authentication, authorization, booking collisions, walk-in tokens,
 * clinical priority rules, consultation states, and audit trails.
 */
require('dotenv').config();
const http = require('http');
const { createApp } = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');

// Models for direct verification
const User = require('../src/models/User');
const Doctor = require('../src/models/Doctor');
const Department = require('../src/models/Department');
const Appointment = require('../src/models/Appointment');
const Visit = require('../src/models/Visit');
const QueueEntry = require('../src/models/QueueEntry');
const AuditLog = require('../src/models/AuditLog');

let app;
let server;
let baseUrl;

const makeRequest = (method, path, body = null, headers = {}) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (e) {
          json = data;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json,
        });
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log('🧪 Starting CareFlow AI Test Suite...');
  let passed = 0;
  let failed = 0;

  const assert = (condition, description) => {
    if (condition) {
      console.log(`  ✅ PASS: ${description}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${description}`);
      failed++;
    }
  };

  try {
    await connectDB();
    app = createApp(null);
    server = http.createServer(app);

    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://localhost:${port}`;
    console.log(`🌐 Test server listening on ${baseUrl}`);

    // Clean test state
    await User.deleteMany({});
    await Department.deleteMany({});
    await Doctor.deleteMany({});
    await Appointment.deleteMany({});
    await Visit.deleteMany({});
    await QueueEntry.deleteMany({});
    await AuditLog.deleteMany({});

    // 1. Setup Department & Doctor
    const dept = await Department.create({
      name: 'General Medicine',
      code: 'GENMED',
      floor: '1st Floor',
    });

    // ----------------------------------------------------
    // TEST 1: Patient Registration (enforces role='patient')
    // ----------------------------------------------------
    console.log('\n--- Test Group 1: Authentication & Privilege Escalation Prevention ---');
    const regRes = await makeRequest('POST', '/api/auth/register', {
      name: 'Alice Patient',
      email: 'alice@test.com',
      password: 'Password123!',
      role: 'admin', // Malicious attempt to escalate role to admin
    });

    assert(regRes.status === 201, 'Patient registration succeeds with 201 Created');
    assert(regRes.data.user.role === 'patient', 'Role escalation prevented: Public user registered strictly as "patient"');
    const patientToken = regRes.data.token;
    const patientId = regRes.data.user.id;

    // ----------------------------------------------------
    // TEST 2: Create Doctor and Receptionist staff
    // ----------------------------------------------------
    const bcrypt = require('bcryptjs');
    const docPass = await bcrypt.hash('DocPass123!', 10);
    const docUser = await User.create({
      name: 'Dr. Test Physician',
      email: 'doctor@test.com',
      passwordHash: docPass,
      role: 'doctor',
    });
    const doctor = await Doctor.create({
      userId: docUser._id,
      departmentId: dept._id,
      specialization: 'Family Medicine',
      schedule: {
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        startTime: '09:00',
        endTime: '17:00',
        slotDurationMinutes: 20,
      },
    });

    const docLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'doctor@test.com',
      password: 'DocPass123!',
    });
    assert(docLoginRes.status === 200, 'Doctor login succeeds');
    const docToken = docLoginRes.data.token;

    const recepPass = await bcrypt.hash('RecepPass123!', 10);
    const recepUser = await User.create({
      name: 'Receptionist Test',
      email: 'recep@test.com',
      passwordHash: recepPass,
      role: 'receptionist',
    });
    const recepLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'recep@test.com',
      password: 'RecepPass123!',
    });
    assert(recepLoginRes.status === 200, 'Receptionist login succeeds');
    const recepToken = recepLoginRes.data.token;

    // ----------------------------------------------------
    // TEST 3: Slot generation & Appointment Booking
    // ----------------------------------------------------
    console.log('\n--- Test Group 2: Appointment Booking & Double-Booking Prevention ---');
    const slotsRes = await makeRequest('GET', `/api/doctors/${doctor._id}/slots?date=2026-10-20`);
    assert(slotsRes.status === 200 && slotsRes.data.slots.length > 0, 'Available slots calculated from doctor schedule');

    const bookingRes = await makeRequest(
      'POST',
      '/api/appointments',
      {
        doctorId: doctor._id.toString(),
        appointmentDate: '2026-10-20',
        startTime: '09:00',
        notes: 'Annual medical physical',
      },
      { Authorization: `Bearer ${patientToken}` }
    );
    assert(bookingRes.status === 201, 'Appointment successfully booked');
    assert(bookingRes.data.appointment.bookingReference.startsWith('CF-'), 'Generated human-readable booking reference');
    const appointmentId = bookingRes.data.appointment._id;

    // Concurrency collision check: attempt booking the same slot
    const conflictRes = await makeRequest(
      'POST',
      '/api/appointments',
      {
        doctorId: doctor._id.toString(),
        appointmentDate: '2026-10-20',
        startTime: '09:00',
      },
      { Authorization: `Bearer ${patientToken}` }
    );
    assert(conflictRes.status === 409, 'Double-booking collision safely rejected with HTTP 409 Conflict');

    // ----------------------------------------------------
    // TEST 4: RBAC Unauthorized Access Rejection
    // ----------------------------------------------------
    console.log('\n--- Test Group 3: Role-Based Authorization Enforcement ---');
    const unauthAnalytics = await makeRequest('GET', '/api/admin/analytics', null, {
      Authorization: `Bearer ${patientToken}`, // Patient trying to access admin route
    });
    assert(unauthAnalytics.status === 403, 'Patient forbidden from accessing administrative analytics (HTTP 403)');

    const unauthCall = await makeRequest('PATCH', `/api/queue/${appointmentId}/call`, null, {
      Authorization: `Bearer ${patientToken}`, // Patient trying to call doctor queue
    });
    assert(unauthCall.status === 403, 'Patient forbidden from calling patient queue');

    // ----------------------------------------------------
    // TEST 5: Receptionist Walk-in Registration & Token Generation
    // ----------------------------------------------------
    console.log('\n--- Test Group 4: Walk-in Registration & Queue Service ---');
    const walkInRes = await makeRequest(
      'POST',
      '/api/walk-ins',
      {
        doctorId: doctor._id.toString(),
        newPatient: {
          name: 'Walk-in Bob',
          email: 'bob.walkin@test.com',
          phone: '+1 555-010-7777',
        },
        notes: 'Walk-in sore throat consultation',
      },
      { Authorization: `Bearer ${recepToken}` }
    );
    assert(walkInRes.status === 201, 'Walk-in registered by receptionist');
    assert(walkInRes.data.tokenNumber.startsWith('W-'), 'Generated unique W-XXX walk-in token');
    const walkInQueueId = walkInRes.data.queueEntry._id;

    // ----------------------------------------------------
    // TEST 6: Clinical Priority Modification Authorization
    // ----------------------------------------------------
    console.log('\n--- Test Group 5: Clinical Priority Authorization & Safety ---');
    // Patient attempts to upgrade priority
    const patientPriorityRes = await makeRequest(
      'PATCH',
      `/api/queue/${walkInQueueId}/priority`,
      { priorityCategory: 'urgent', priorityReason: 'I want to go first' },
      { Authorization: `Bearer ${patientToken}` }
    );
    assert(patientPriorityRes.status === 403, 'Patient prohibited from altering clinical priority (Safety Rule)');

    // Doctor upgrades priority with clinical justification
    const doctorPriorityRes = await makeRequest(
      'PATCH',
      `/api/queue/${walkInQueueId}/priority`,
      { priorityCategory: 'urgent', priorityReason: 'Acute fever with labored breathing' },
      { Authorization: `Bearer ${docToken}` }
    );
    assert(doctorPriorityRes.status === 200, 'Authorized doctor successfully updated priority to URGENT');
    assert(doctorPriorityRes.data.entry.priorityCategory === 'urgent', 'Priority category stored as urgent');

    // ----------------------------------------------------
    // TEST 7: Consultation Lifecycle (Call -> Start -> Complete)
    // ----------------------------------------------------
    console.log('\n--- Test Group 6: Consultation Lifecycle & Queue Recalculation ---');
    const callRes = await makeRequest('PATCH', `/api/queue/${walkInQueueId}/call`, null, {
      Authorization: `Bearer ${docToken}`,
    });
    assert(callRes.status === 200, 'Doctor called patient for consultation');

    const startRes = await makeRequest('PATCH', `/api/queue/${walkInQueueId}/start`, null, {
      Authorization: `Bearer ${docToken}`,
    });
    assert(startRes.status === 200, 'Consultation marked In Progress');

    const completeRes = await makeRequest('PATCH', `/api/queue/${walkInQueueId}/complete`, null, {
      Authorization: `Bearer ${docToken}`,
    });
    assert(completeRes.status === 200, 'Consultation marked Completed');

    // ----------------------------------------------------
    // TEST 8: Audit Log Verification
    // ----------------------------------------------------
    console.log('\n--- Test Group 7: Audit Trail Verification ---');
    const auditLogsCount = await AuditLog.countDocuments({});
    assert(auditLogsCount >= 4, `Clinical and administrative events audited in MongoDB (Count: ${auditLogsCount})`);

    console.log('\n====================================================');
    console.log(`🏁 Test Results: ${passed} Passed, ${failed} Failed`);
    console.log('====================================================');

    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Test Suite encountered fatal error:', err);
    if (server) await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
    process.exit(1);
  }
};

runTests();
