package com.guerra.medview.service;

import com.guerra.medview.dto.TriageRequest;
import com.guerra.medview.exception.BusinessRuleException;
import com.guerra.medview.exception.DoctorNotFoundException;
import com.guerra.medview.exception.PatientNotFoundException;
import com.guerra.medview.exception.TriageNotFoundException;
import com.guerra.medview.model.Doctor;
import com.guerra.medview.model.Patient;
import com.guerra.medview.model.Triage;
import com.guerra.medview.repository.DoctorRepository;
import com.guerra.medview.repository.PatientRepository;
import com.guerra.medview.repository.TriageRepository;
import com.guerra.medview.model.RiskLevel;
import com.guerra.medview.service.risk.RiskClassifier;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TriageServiceTest {

    private static final ZoneId ZONE = ZoneId.of("America/Recife");

    @Mock
    private TriageRepository triageRepository;
    @Mock
    private PatientRepository patientRepository;
    @Mock
    private DoctorRepository doctorRepository;

    private TriageService triageService;

    @BeforeEach
    void setUp() {
        // Fixed "today": 27/11/2026 10:00 in Recife.
        Clock fixed = Clock.fixed(Instant.parse("2026-11-27T13:00:00Z"), ZONE);
        triageService = new TriageService(triageRepository, patientRepository, doctorRepository, new RiskClassifier(), fixed);
    }

    private static TriageRequest request(int systolic, int diastolic) {
        return new TriageRequest(systolic, diastolic, 180, true, true, false, false, false, true, "obs");
    }

    private static Patient patient(LocalDate birthDate) {
        Patient patient = new Patient();
        patient.setId(1L);
        patient.setName("Maria");
        patient.setBirthDate(birthDate);
        return patient;
    }

    private static Doctor doctor() {
        Doctor doctor = new Doctor();
        doctor.setId(7L);
        doctor.setName("Dra. Ana");
        return doctor;
    }

    @Test
    void registerComputesAgeAndStoresData() {
        Patient patient = patient(LocalDate.of(1980, 5, 20));
        Doctor doctor = doctor();
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findById(7L)).thenReturn(Optional.of(doctor));
        when(triageRepository.save(any(Triage.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Triage saved = triageService.register(1L, 7L, request(150, 95));

        assertSame(patient, saved.getPatient());
        assertSame(doctor, saved.getDoctor());
        assertEquals(46, saved.getAgeAtTriage());
        assertEquals(LocalDateTime.of(2026, 11, 27, 10, 0), saved.getTriagedAt());
        assertEquals(150, saved.getSystolicPressure());
        assertEquals(95, saved.getDiastolicPressure());
        assertEquals(180, saved.getGlucoseMgDl());
        assertTrue(saved.isFasting());
        assertTrue(saved.isDiabetes());
        assertTrue(saved.isObesity());
        assertEquals("obs", saved.getNotes());
        // 150/95 (2) + fasting 180 (2) + age 46 (1) + diabetes (1) + obesity (1) = 7
        assertEquals(7, saved.getRiskScore());
        assertEquals(RiskLevel.HIGH, saved.getRiskLevel());
        assertTrue(saved.getRiskReasons().size() >= 4);
    }

    @Test
    void ageIsNotIncrementedBeforeTheBirthday() {
        // Birthday is 28/11: the day before it, the patient is still 44 (not yet 45).
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(LocalDate.of(1981, 11, 28))));
        when(doctorRepository.findById(7L)).thenReturn(Optional.of(doctor()));
        when(triageRepository.save(any(Triage.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(44, triageService.register(1L, 7L, request(150, 95)).getAgeAtTriage());
    }

    @Test
    void registerFailsWhenPatientIsMissing() {
        when(patientRepository.findById(1L)).thenReturn(Optional.empty());

        assertThrows(PatientNotFoundException.class, () -> triageService.register(1L, 7L, request(150, 95)));
        verify(triageRepository, never()).save(any(Triage.class));
    }

    @Test
    void registerFailsWhenDoctorIsMissing() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(LocalDate.of(1980, 5, 20))));
        when(doctorRepository.findById(7L)).thenReturn(Optional.empty());

        assertThrows(DoctorNotFoundException.class, () -> triageService.register(1L, 7L, request(150, 95)));
    }

    @Test
    void registerFailsWhenPatientHasNoBirthDate() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(null)));
        when(doctorRepository.findById(7L)).thenReturn(Optional.of(doctor()));

        assertThrows(BusinessRuleException.class, () -> triageService.register(1L, 7L, request(150, 95)));
        verify(triageRepository, never()).save(any(Triage.class));
    }

    @Test
    void registerFailsWhenSystolicIsNotGreaterThanDiastolic() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(LocalDate.of(1980, 5, 20))));
        when(doctorRepository.findById(7L)).thenReturn(Optional.of(doctor()));

        assertThrows(BusinessRuleException.class, () -> triageService.register(1L, 7L, request(90, 90)));
        verify(triageRepository, never()).save(any(Triage.class));
    }

    @Test
    void findByIdThrowsWhenMissing() {
        when(triageRepository.findById(5L)).thenReturn(Optional.empty());

        assertThrows(TriageNotFoundException.class, () -> triageService.findById(5L));
    }

    @Test
    void findByPatientReturnsHistory() {
        when(patientRepository.existsById(1L)).thenReturn(true);
        when(triageRepository.findByPatientIdOrderByTriagedAtDesc(1L)).thenReturn(List.of(new Triage()));

        assertEquals(1, triageService.findByPatient(1L).size());
    }

    @Test
    void findByPatientThrowsWhenPatientIsMissing() {
        when(patientRepository.existsById(1L)).thenReturn(false);

        assertThrows(PatientNotFoundException.class, () -> triageService.findByPatient(1L));
    }
}
