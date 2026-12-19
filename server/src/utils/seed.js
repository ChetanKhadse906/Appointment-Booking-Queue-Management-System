require('dotenv').config();
const dns = require('dns');
try { dns.setDefaultResultOrder('ipv4first'); } catch {}
const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/db');

// Models
const User = require('../models/User');
const PatientProfile = require('../models/PatientProfile');
const Department = require('../models/Department');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const Visit = require('../models/Visit');
const QueueEntry = require('../models/QueueEntry');
const ClinicPolicy = require('../models/ClinicPolicy');
const AuditLog = require('../models/AuditLog');

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting CareFlow AI Database Seeding...');
    await connectDB();

    // Clear existing collections safely
    await User.deleteMany({});
    await PatientProfile.deleteMany({});
    await Department.deleteMany({});
    await Doctor.deleteMany({});
    await Appointment.deleteMany({});
    await Visit.deleteMany({});
    await QueueEntry.deleteMany({});
    await ClinicPolicy.deleteMany({});
    await AuditLog.deleteMany({});

    console.log('🧹 Existing collections cleaned.');

    // 1. Create Clinic Policy
    await ClinicPolicy.create({
      clinicId: 'main-clinic',
      clinicName: 'CareFlow Medical Center',
      defaultSlotDurationMinutes: 20,
      emergencyInstructions:
        'CRITICAL: For chest pain, stroke symptoms, uncontrolled bleeding or severe trauma, bypass normal queue and proceed immediately to ER / alert nurse station.',
      longWaitThresholdMinutes: 45,
    });

    // 2. Create Departments (5 Medical Departments)
    const departmentsData = [
      {
        name: 'General Medicine',
        code: 'GENMED',
        description: 'Primary adult healthcare, general consultations, diagnostic screenings, and preventive care.',
        floor: 'Ground Floor, Wing A',
      },
      {
        name: 'Cardiology',
        code: 'CARD',
        description: 'Comprehensive cardiovascular care, ECG diagnostics, heart failure, and hypertension management.',
        floor: '1st Floor, Wing B',
      },
      {
        name: 'Pediatrics',
        code: 'PEDI',
        description: 'Dedicated child healthcare, developmental assessments, and immunization services.',
        floor: 'Ground Floor, Wing C',
      },
      {
        name: 'Orthopedics',
        code: 'ORTHO',
        description: 'Musculoskeletal treatment, joint health, fracture care, and physical rehabilitation.',
        floor: '2nd Floor, Wing A',
      },
      {
        name: 'Neurology',
        code: 'NEURO',
        description: 'Neurological evaluation, migraine management, and nerve disorder therapies.',
        floor: '2nd Floor, Wing B',
      },
    ];

    const departments = await Department.insertMany(departmentsData);
    const deptMap = {};
    departments.forEach((d) => {
      deptMap[d.code] = d;
    });

    console.log(`✅ Created ${departments.length} Medical Departments.`);

    // 3. Password Hashing
    const adminHash = await bcrypt.hash('AdminPassword123!', 10);
    const receptionistHash = await bcrypt.hash('ReceptionPassword123!', 10);
    const doctorHash = await bcrypt.hash('DoctorPassword123!', 10);
    const patientHash = await bcrypt.hash('PatientPassword123!', 10);

    // 4. Create Admin & Receptionist Users
    const adminUser = await User.create({
      name: 'Dr. Gregory House (Administrator)',
      email: 'admin@careflow.com',
      phone: '+1 555-010-0001',
      passwordHash: adminHash,
      role: 'admin',
      accountStatus: 'active',
      clinicId: 'main-clinic',
    });

    const receptionistUser = await User.create({
      name: 'Clara Oswald (Head Receptionist)',
      email: 'receptionist@careflow.com',
      phone: '+1 555-010-0002',
      passwordHash: receptionistHash,
      role: 'receptionist',
      accountStatus: 'active',
      clinicId: 'main-clinic',
    });

    console.log('✅ Created Admin & Receptionist Accounts.');

    // 5. Create 4 Doctors For Each Department (20 Doctors Total)
    const doctorsConfig = [
      // --- GENERAL MEDICINE (GENMED) ---
      {
        name: 'Dr. Michael Chen',
        email: 'dr.chen@careflow.com',
        phone: '+1 555-010-1001',
        deptCode: 'GENMED',
        specialization: 'Internal Medicine & Geriatrics',
        qualifications: 'MBBS, MD Internal Med, Johns Hopkins',
        experienceYears: 12,
        consultationFee: 80,
        roomNumber: 'Room 105 (Consultation A)',
      },
      {
        name: 'Dr. Lisa Ray',
        email: 'dr.lisa@careflow.com',
        phone: '+1 555-010-1002',
        deptCode: 'GENMED',
        specialization: 'Family Medicine & Preventive Healthcare',
        qualifications: 'MD Family Practice, Stanford Medicine',
        experienceYears: 9,
        consultationFee: 75,
        roomNumber: 'Room 106 (Consultation B)',
      },
      {
        name: 'Dr. James Wilson',
        email: 'dr.wilson@careflow.com',
        phone: '+1 555-010-1003',
        deptCode: 'GENMED',
        specialization: 'Comprehensive Primary Care & Metabolic Health',
        qualifications: 'MD, FACP, Harvard Medical School',
        experienceYears: 15,
        consultationFee: 90,
        roomNumber: 'Room 107 (Consultation C)',
      },
      {
        name: 'Dr. Priya Sharma',
        email: 'dr.sharma@careflow.com',
        phone: '+1 555-010-1004',
        deptCode: 'GENMED',
        specialization: 'Infectious Diseases & General Wellness',
        qualifications: 'MBBS, MD, Oxford Medical Fellow',
        experienceYears: 11,
        consultationFee: 85,
        roomNumber: 'Room 108 (Consultation D)',
      },

      // --- CARDIOLOGY (CARD) ---
      {
        name: 'Dr. Sarah Jenkins',
        email: 'dr.sarah@careflow.com',
        phone: '+1 555-010-2001',
        deptCode: 'CARD',
        specialization: 'Interventional Cardiology & Coronary Care',
        qualifications: 'MD, FACC, Harvard Medical School',
        experienceYears: 14,
        consultationFee: 130,
        roomNumber: 'Room 102 (Cardio Suite A)',
      },
      {
        name: 'Dr. Marcus Vance',
        email: 'dr.vance@careflow.com',
        phone: '+1 555-010-2002',
        deptCode: 'CARD',
        specialization: 'Electrophysiology & Heart Rhythm Management',
        qualifications: 'MD, FHRS, Cleveland Clinic Fellow',
        experienceYears: 16,
        consultationFee: 140,
        roomNumber: 'Room 103 (Cardio Suite B)',
      },
      {
        name: 'Dr. Anita Desai',
        email: 'dr.desai@careflow.com',
        phone: '+1 555-010-2003',
        deptCode: 'CARD',
        specialization: 'Heart Failure & Preventive Cardiology',
        qualifications: 'MD Cardiology, Columbia University',
        experienceYears: 10,
        consultationFee: 120,
        roomNumber: 'Room 104 (Cardio Suite C)',
      },
      {
        name: 'Dr. Carlos Mendez',
        email: 'dr.mendez@careflow.com',
        phone: '+1 555-010-2004',
        deptCode: 'CARD',
        specialization: 'Echocardiography & Vascular Imaging',
        qualifications: 'MD, FASE, Baylor College of Medicine',
        experienceYears: 8,
        consultationFee: 115,
        roomNumber: 'Room 105B (Cardio Echo Lab)',
      },

      // --- PEDIATRICS (PEDI) ---
      {
        name: 'Dr. Emily Rodriguez',
        email: 'dr.emily@careflow.com',
        phone: '+1 555-010-3001',
        deptCode: 'PEDI',
        specialization: 'Pediatric Care & Adolescent Medicine',
        qualifications: 'MD Pediatrics, Stanford Healthcare',
        experienceYears: 10,
        consultationFee: 90,
        roomNumber: 'Room 110 (Pediatrics Wing A)',
      },
      {
        name: 'Dr. Benjamin Hayes',
        email: 'dr.hayes@careflow.com',
        phone: '+1 555-010-3002',
        deptCode: 'PEDI',
        specialization: 'Neonatology & Early Childhood Development',
        qualifications: 'MD, FAAP, Boston Children’s Hospital',
        experienceYears: 13,
        consultationFee: 95,
        roomNumber: 'Room 111 (Pediatrics Wing B)',
      },
      {
        name: 'Dr. Mei Lin',
        email: 'dr.lin@careflow.com',
        phone: '+1 555-010-3003',
        deptCode: 'PEDI',
        specialization: 'Pediatric Pulmonology & Allergy Care',
        qualifications: 'MD, UCLA Medical Center',
        experienceYears: 8,
        consultationFee: 85,
        roomNumber: 'Room 112 (Pediatrics Wing C)',
      },
      {
        name: 'Dr. Samuel O\'Connor',
        email: 'dr.oconnor@careflow.com',
        phone: '+1 555-010-3004',
        deptCode: 'PEDI',
        specialization: 'General Pediatrics & Immunization Specialist',
        qualifications: 'MD Pediatrics, University of Chicago',
        experienceYears: 12,
        consultationFee: 90,
        roomNumber: 'Room 113 (Pediatrics Wing D)',
      },

      // --- ORTHOPEDICS (ORTHO) ---
      {
        name: 'Dr. David Patel',
        email: 'dr.patel@careflow.com',
        phone: '+1 555-010-4001',
        deptCode: 'ORTHO',
        specialization: 'Orthopedic Surgery & Sports Injuries',
        qualifications: 'MS Ortho, FRCS, Mayo Clinic Fellow',
        experienceYears: 15,
        consultationFee: 125,
        roomNumber: 'Room 204 (Ortho Clinic A)',
      },
      {
        name: 'Dr. Rachel Kim',
        email: 'dr.kim@careflow.com',
        phone: '+1 555-010-4002',
        deptCode: 'ORTHO',
        specialization: 'Joint Replacement & Arthroscopy',
        qualifications: 'MD Orthopedics, Johns Hopkins Hospital',
        experienceYears: 11,
        consultationFee: 120,
        roomNumber: 'Room 205 (Ortho Clinic B)',
      },
      {
        name: 'Dr. Arthur Pendelton',
        email: 'dr.pendelton@careflow.com',
        phone: '+1 555-010-4003',
        deptCode: 'ORTHO',
        specialization: 'Trauma Reconstruction & Fracture Care',
        qualifications: 'MD, FAAOS, Massachusetts General',
        experienceYears: 17,
        consultationFee: 135,
        roomNumber: 'Room 206 (Ortho Clinic C)',
      },
      {
        name: 'Dr. Elena Rostova',
        email: 'dr.rostova@careflow.com',
        phone: '+1 555-010-4004',
        deptCode: 'ORTHO',
        specialization: 'Spine Surgery & Musculoskeletal Health',
        qualifications: 'MD Spine Fellow, Zurich University Hospital',
        experienceYears: 9,
        consultationFee: 130,
        roomNumber: 'Room 207 (Ortho Clinic D)',
      },

      // --- NEUROLOGY (NEURO) ---
      {
        name: 'Dr. Alexander Wright',
        email: 'dr.wright@careflow.com',
        phone: '+1 555-010-5001',
        deptCode: 'NEURO',
        specialization: 'Stroke Medicine & Neurovascular Intervention',
        qualifications: 'MD Neurology, FAAN, Mayo Clinic',
        experienceYears: 16,
        consultationFee: 140,
        roomNumber: 'Room 210 (Neuro Suite A)',
      },
      {
        name: 'Dr. Sophia Martinez',
        email: 'dr.martinez@careflow.com',
        phone: '+1 555-010-5002',
        deptCode: 'NEURO',
        specialization: 'Epilepsy & Clinical Neurophysiology',
        qualifications: 'MD, PhD Neuroscience, Yale University',
        experienceYears: 12,
        consultationFee: 130,
        roomNumber: 'Room 211 (Neuro Suite B)',
      },
      {
        name: 'Dr. Tariq Al-Mansoor',
        email: 'dr.mansoor@careflow.com',
        phone: '+1 555-010-5003',
        deptCode: 'NEURO',
        specialization: 'Movement Disorders & Parkinson\'s Therapy',
        qualifications: 'MD, FRCP Neurology, Queen Square London',
        experienceYears: 14,
        consultationFee: 135,
        roomNumber: 'Room 212 (Neuro Suite C)',
      },
      {
        name: 'Dr. Chloe Bennett',
        email: 'dr.bennett@careflow.com',
        phone: '+1 555-010-5004',
        deptCode: 'NEURO',
        specialization: 'Cognitive Neurology & Migraine Management',
        qualifications: 'MD Neurology, Northwestern Medicine',
        experienceYears: 7,
        consultationFee: 120,
        roomNumber: 'Room 213 (Neuro Suite D)',
      },
    ];

    const createdDoctors = [];
    const doctorByEmail = {};

    for (const d of doctorsConfig) {
      const user = await User.create({
        name: d.name,
        email: d.email,
        phone: d.phone,
        passwordHash: doctorHash,
        role: 'doctor',
        accountStatus: 'active',
        clinicId: 'main-clinic',
      });

      const doctorDoc = await Doctor.create({
        userId: user._id,
        departmentId: deptMap[d.deptCode]._id,
        clinicId: 'main-clinic',
        specialization: d.specialization,
        qualifications: d.qualifications,
        experienceYears: d.experienceYears,
        consultationFee: d.consultationFee,
        roomNumber: d.roomNumber,
        schedule: {
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6], // Available every day for rich demo
          startTime: '09:00',
          endTime: '17:00',
          slotDurationMinutes: 20,
        },
        averageConsultationMinutes: 15,
        isActive: true,
      });

      const doctorObj = { ...doctorDoc.toObject(), user };
      createdDoctors.push(doctorObj);
      doctorByEmail[d.email] = doctorObj;
    }

    console.log(`✅ Created ${createdDoctors.length} Doctors with schedules (4 per department across 5 departments).`);

    // 6. Create 14 Diverse Patients
    const patientsData = [
      {
        name: 'John Doe',
        email: 'john.doe@example.com',
        phone: '+1 555-010-0021',
        gender: 'male',
        bloodGroup: 'O+',
        dob: '1988-06-14',
      },
      {
        name: 'Jane Smith',
        email: 'jane.smith@example.com',
        phone: '+1 555-010-0022',
        gender: 'female',
        bloodGroup: 'A+',
        dob: '1992-11-20',
      },
      {
        name: 'Robert Taylor',
        email: 'robert.taylor@example.com',
        phone: '+1 555-010-0023',
        gender: 'male',
        bloodGroup: 'B+',
        dob: '1975-03-08',
      },
      {
        name: 'Maria Garcia',
        email: 'maria.garcia@example.com',
        phone: '+1 555-010-0024',
        gender: 'female',
        bloodGroup: 'AB+',
        dob: '1984-09-15',
      },
      {
        name: 'William Davis',
        email: 'william.davis@example.com',
        phone: '+1 555-010-0025',
        gender: 'male',
        bloodGroup: 'O-',
        dob: '1968-12-03',
      },
      {
        name: 'Olivia Brown',
        email: 'olivia.brown@example.com',
        phone: '+1 555-010-0026',
        gender: 'female',
        bloodGroup: 'A-',
        dob: '1995-04-18',
      },
      {
        name: 'Lucas Miller',
        email: 'lucas.miller@example.com',
        phone: '+1 555-010-0027',
        gender: 'male',
        bloodGroup: 'B-',
        dob: '2016-07-22', // pediatric child
      },
      {
        name: 'Sophia Wilson',
        email: 'sophia.wilson@example.com',
        phone: '+1 555-010-0028',
        gender: 'female',
        bloodGroup: 'O+',
        dob: '2018-02-11', // pediatric child
      },
      {
        name: 'Ethan Moore',
        email: 'ethan.moore@example.com',
        phone: '+1 555-010-0029',
        gender: 'male',
        bloodGroup: 'A+',
        dob: '1999-05-30',
      },
      {
        name: 'Isabella Taylor',
        email: 'isabella.taylor@example.com',
        phone: '+1 555-010-0030',
        gender: 'female',
        bloodGroup: 'AB-',
        dob: '1982-08-25',
      },
      {
        name: 'Noah Anderson',
        email: 'noah.anderson@example.com',
        phone: '+1 555-010-0031',
        gender: 'male',
        bloodGroup: 'B+',
        dob: '1990-10-14',
      },
      {
        name: 'Ava Thomas',
        email: 'ava.thomas@example.com',
        phone: '+1 555-010-0032',
        gender: 'female',
        bloodGroup: 'O+',
        dob: '1979-01-28',
      },
      {
        name: 'Liam Jackson',
        email: 'liam.jackson@example.com',
        phone: '+1 555-010-0033',
        gender: 'male',
        bloodGroup: 'A+',
        dob: '2001-09-04',
      },
      {
        name: 'Emma White',
        email: 'emma.white@example.com',
        phone: '+1 555-010-0034',
        gender: 'female',
        bloodGroup: 'O-',
        dob: '1993-04-12',
      },
    ];

    const createdPatients = [];
    for (const p of patientsData) {
      const user = await User.create({
        name: p.name,
        email: p.email,
        phone: p.phone,
        passwordHash: patientHash,
        role: 'patient',
        accountStatus: 'active',
        clinicId: 'main-clinic',
      });

      await PatientProfile.create({
        userId: user._id,
        dob: new Date(p.dob),
        gender: p.gender,
        bloodGroup: p.bloodGroup,
        emergencyContact: {
          name: 'Primary Contact',
          phone: '+1 555-010-9999',
          relationship: 'Family Member',
        },
        address: '100 Health Sciences Way, Metro City',
      });

      createdPatients.push(user);
    }

    console.log(`✅ Created ${createdPatients.length} Patient Accounts with comprehensive clinical profiles.`);

    // 7. Seed Appointments & Live Queue Entries Across Departments
    const today = new Date().toISOString().slice(0, 10);

    // Helpers to create appointments and queue tickets
    const drChen = doctorByEmail['dr.chen@careflow.com'];
    const drLisa = doctorByEmail['dr.lisa@careflow.com'];
    const drSarah = doctorByEmail['dr.sarah@careflow.com'];
    const drVance = doctorByEmail['dr.vance@careflow.com'];
    const drEmily = doctorByEmail['dr.emily@careflow.com'];
    const drPatel = doctorByEmail['dr.patel@careflow.com'];
    const drKim = doctorByEmail['dr.kim@careflow.com'];
    const drWright = doctorByEmail['dr.wright@careflow.com'];

    // 1. John Doe (General Med - Dr. Chen) - Checked In (Waiting Queue)
    const appt1 = await Appointment.create({
      patientId: createdPatients[0]._id,
      doctorId: drChen._id,
      departmentId: drChen.departmentId,
      clinicId: 'main-clinic',
      appointmentDate: today,
      startTime: '09:20',
      endTime: '09:40',
      bookingReference: 'CF-20261012-A101',
      status: 'checked_in',
      checkInTime: new Date(Date.now() - 30 * 60 * 1000),
      notes: 'Follow-up on seasonal allergies and routine vitals review.',
    });

    const visit1 = await Visit.create({
      patientId: createdPatients[0]._id,
      doctorId: drChen._id,
      departmentId: drChen.departmentId,
      clinicId: 'main-clinic',
      visitType: 'appointment',
      appointmentId: appt1._id,
      visitDate: today,
      arrivalTime: new Date(Date.now() - 30 * 60 * 1000),
      status: 'waiting',
      createdBy: receptionistUser._id,
    });

    await QueueEntry.create({
      visitId: visit1._id,
      patientId: createdPatients[0]._id,
      doctorId: drChen._id,
      departmentId: drChen.departmentId,
      clinicId: 'main-clinic',
      tokenNumber: 'A-001',
      priorityCategory: 'standard',
      queueStatus: 'waiting',
      createdAt: new Date(Date.now() - 30 * 60 * 1000),
    });

    // 2. Jane Smith (General Med - Dr. Chen) - Walk-in Urgent Priority
    const visit2 = await Visit.create({
      patientId: createdPatients[1]._id,
      doctorId: drChen._id,
      departmentId: drChen.departmentId,
      clinicId: 'main-clinic',
      visitType: 'walk_in',
      visitDate: today,
      arrivalTime: new Date(Date.now() - 15 * 60 * 1000),
      status: 'waiting',
      createdBy: receptionistUser._id,
      notes: 'Severe acute migraine with visual aura.',
    });

    await QueueEntry.create({
      visitId: visit2._id,
      patientId: createdPatients[1]._id,
      doctorId: drChen._id,
      departmentId: drChen.departmentId,
      clinicId: 'main-clinic',
      tokenNumber: 'W-001',
      priorityCategory: 'urgent',
      priorityReason: 'Acute migraine with extreme photophobia and elevated blood pressure.',
      priorityAssignedBy: adminUser._id,
      priorityAssignedAt: new Date(Date.now() - 12 * 60 * 1000),
      queueStatus: 'waiting',
      createdAt: new Date(Date.now() - 15 * 60 * 1000),
    });

    // 3. Robert Taylor (Cardiology - Dr. Sarah Jenkins) - Confirmed Appointment
    await Appointment.create({
      patientId: createdPatients[2]._id,
      doctorId: drSarah._id,
      departmentId: drSarah.departmentId,
      clinicId: 'main-clinic',
      appointmentDate: today,
      startTime: '10:00',
      endTime: '10:20',
      bookingReference: 'CF-20261012-C102',
      status: 'confirmed',
      notes: 'Annual cardiology screening and echocardiogram review.',
    });

    // 4. Maria Garcia (Cardiology - Dr. Sarah Jenkins) - Walk-in Urgent (Waiting Queue)
    const visitCardio = await Visit.create({
      patientId: createdPatients[3]._id,
      doctorId: drSarah._id,
      departmentId: drSarah.departmentId,
      clinicId: 'main-clinic',
      visitType: 'walk_in',
      visitDate: today,
      arrivalTime: new Date(Date.now() - 20 * 60 * 1000),
      status: 'waiting',
      createdBy: receptionistUser._id,
      notes: 'Chest discomfort and shortness of breath upon exertion.',
    });

    await QueueEntry.create({
      visitId: visitCardio._id,
      patientId: createdPatients[3]._id,
      doctorId: drSarah._id,
      departmentId: drSarah.departmentId,
      clinicId: 'main-clinic',
      tokenNumber: 'C-101',
      priorityCategory: 'urgent',
      priorityReason: 'Angina-like chest discomfort requiring immediate ECG evaluation.',
      priorityAssignedBy: receptionistUser._id,
      priorityAssignedAt: new Date(Date.now() - 18 * 60 * 1000),
      queueStatus: 'waiting',
      createdAt: new Date(Date.now() - 20 * 60 * 1000),
    });

    // 5. William Davis (General Med - Dr. Lisa Ray) - Checked In (Waiting Queue)
    const apptGenMed2 = await Appointment.create({
      patientId: createdPatients[4]._id,
      doctorId: drLisa._id,
      departmentId: drLisa.departmentId,
      clinicId: 'main-clinic',
      appointmentDate: today,
      startTime: '09:40',
      endTime: '10:00',
      bookingReference: 'CF-20261012-A103',
      status: 'checked_in',
      checkInTime: new Date(Date.now() - 10 * 60 * 1000),
      notes: 'Type 2 Diabetes routine follow-up and HbA1c review.',
    });

    const visitGenMed2 = await Visit.create({
      patientId: createdPatients[4]._id,
      doctorId: drLisa._id,
      departmentId: drLisa.departmentId,
      clinicId: 'main-clinic',
      visitType: 'appointment',
      appointmentId: apptGenMed2._id,
      visitDate: today,
      arrivalTime: new Date(Date.now() - 10 * 60 * 1000),
      status: 'waiting',
      createdBy: receptionistUser._id,
    });

    await QueueEntry.create({
      visitId: visitGenMed2._id,
      patientId: createdPatients[4]._id,
      doctorId: drLisa._id,
      departmentId: drLisa.departmentId,
      clinicId: 'main-clinic',
      tokenNumber: 'A-002',
      priorityCategory: 'standard',
      queueStatus: 'waiting',
      createdAt: new Date(Date.now() - 10 * 60 * 1000),
    });

    // 6. Lucas Miller (Pediatrics - Dr. Emily Rodriguez) - Walk-in Waiting
    const visitPedi = await Visit.create({
      patientId: createdPatients[6]._id,
      doctorId: drEmily._id,
      departmentId: drEmily.departmentId,
      clinicId: 'main-clinic',
      visitType: 'walk_in',
      visitDate: today,
      arrivalTime: new Date(Date.now() - 12 * 60 * 1000),
      status: 'waiting',
      createdBy: receptionistUser._id,
      notes: 'Childhood seasonal asthma flare-up and wheezing.',
    });

    await QueueEntry.create({
      visitId: visitPedi._id,
      patientId: createdPatients[6]._id,
      doctorId: drEmily._id,
      departmentId: drEmily.departmentId,
      clinicId: 'main-clinic',
      tokenNumber: 'P-201',
      priorityCategory: 'standard',
      queueStatus: 'waiting',
      createdAt: new Date(Date.now() - 12 * 60 * 1000),
    });

    // 7. Ethan Moore (Orthopedics - Dr. David Patel) - Walk-in Urgent
    const visitOrtho = await Visit.create({
      patientId: createdPatients[8]._id,
      doctorId: drPatel._id,
      departmentId: drPatel.departmentId,
      clinicId: 'main-clinic',
      visitType: 'walk_in',
      visitDate: today,
      arrivalTime: new Date(Date.now() - 16 * 60 * 1000),
      status: 'waiting',
      createdBy: receptionistUser._id,
      notes: 'Soccer injury: acute right ankle swelling and inability to bear weight.',
    });

    await QueueEntry.create({
      visitId: visitOrtho._id,
      patientId: createdPatients[8]._id,
      doctorId: drPatel._id,
      departmentId: drPatel.departmentId,
      clinicId: 'main-clinic',
      tokenNumber: 'O-301',
      priorityCategory: 'urgent',
      priorityReason: 'Acute traumatic joint injury requiring X-Ray verification.',
      priorityAssignedBy: receptionistUser._id,
      priorityAssignedAt: new Date(Date.now() - 14 * 60 * 1000),
      queueStatus: 'waiting',
      createdAt: new Date(Date.now() - 16 * 60 * 1000),
    });

    // 8. Isabella Taylor (Neurology - Dr. Alexander Wright) - Confirmed Appointment
    await Appointment.create({
      patientId: createdPatients[9]._id,
      doctorId: drWright._id,
      departmentId: drWright.departmentId,
      clinicId: 'main-clinic',
      appointmentDate: today,
      startTime: '11:00',
      endTime: '11:20',
      bookingReference: 'CF-20261012-N401',
      status: 'confirmed',
      notes: 'Follow-up consultation for recurring neuropathic pain.',
    });

    // 9. Noah Anderson (Orthopedics - Dr. Rachel Kim) - Confirmed Appointment
    await Appointment.create({
      patientId: createdPatients[10]._id,
      doctorId: drKim._id,
      departmentId: drKim.departmentId,
      clinicId: 'main-clinic',
      appointmentDate: today,
      startTime: '13:00',
      endTime: '13:20',
      bookingReference: 'CF-20261012-O302',
      status: 'confirmed',
      notes: 'Post-operative physical rehabilitation assessment.',
    });

    // 10. Olivia Brown (Cardiology - Dr. Marcus Vance) - Confirmed Appointment
    await Appointment.create({
      patientId: createdPatients[5]._id,
      doctorId: drVance._id,
      departmentId: drVance.departmentId,
      clinicId: 'main-clinic',
      appointmentDate: today,
      startTime: '14:00',
      endTime: '14:20',
      bookingReference: 'CF-20261012-C103',
      status: 'confirmed',
      notes: 'Holter monitor readout and arrhythmia review.',
    });

    console.log('✅ Demo appointments, walk-in visits, and live queue entries created across all departments.');
    console.log('===========================================================');
    console.log('🎉 SEED COMPLETED SUCCESSFULLY!');
    console.log('-----------------------------------------------------------');
    console.log(`📊 Total Departments: ${departments.length}`);
    console.log(`👨‍⚕️ Total Doctors:     ${createdDoctors.length} (4 for each department)`);
    console.log(`👥 Total Patients:    ${createdPatients.length}`);
    console.log('-----------------------------------------------------------');
    console.log('Demo Credentials for Login:');
    console.log('👑 Admin:          admin@careflow.com        / AdminPassword123!');
    console.log('💼 Receptionist:   receptionist@careflow.com / ReceptionPassword123!');
    console.log('🩺 Doctors:        Password for all: DoctorPassword123!');
    console.log('   • Gen Med:     dr.chen@careflow.com, dr.lisa@careflow.com, dr.wilson@careflow.com, dr.sharma@careflow.com');
    console.log('   • Cardiology:  dr.sarah@careflow.com, dr.vance@careflow.com, dr.desai@careflow.com, dr.mendez@careflow.com');
    console.log('   • Pediatrics:  dr.emily@careflow.com, dr.hayes@careflow.com, dr.lin@careflow.com, dr.oconnor@careflow.com');
    console.log('   • Orthopedics: dr.patel@careflow.com, dr.kim@careflow.com, dr.pendelton@careflow.com, dr.rostova@careflow.com');
    console.log('   • Neurology:   dr.wright@careflow.com, dr.martinez@careflow.com, dr.mansoor@careflow.com, dr.bennett@careflow.com');
    console.log('👤 Patients:       Password for all: PatientPassword123!');
    console.log('   • Patients:    john.doe@example.com, jane.smith@example.com, maria.garcia@example.com, etc.');
    console.log('===========================================================');

    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed with error:', err);
    process.exit(1);
  }
};

seedDatabase();
